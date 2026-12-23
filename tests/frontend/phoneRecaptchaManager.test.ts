import assert from 'node:assert/strict';
import test from 'node:test';
import {
  PhoneRecaptchaManager,
  RecaptchaLifecycleAbortedError,
  type CreateRecaptchaVerifierOptions,
} from '../../src/services/phoneRecaptchaManager.ts';
import {
  formatE164Phone,
  validateCountryMobile,
  validateOtpCode,
} from '../../src/utils/authValidation.ts';

class FakeElement {
  children: FakeElement[] = [];
  parentNode: FakeElement | null = null;
  isConnected = true;
  attributes: Record<string, string> = {};
  ownerDocument: { createElement: (tag: string) => FakeElement };

  constructor(doc?: { createElement: (tag: string) => FakeElement }) {
    this.ownerDocument = doc ?? {
      createElement: () => new FakeElement(this.ownerDocument),
    };
  }

  get firstChild(): FakeElement | null {
    return this.children[0] ?? null;
  }

  setAttribute(name: string, value: string): void {
    this.attributes[name] = value;
  }

  appendChild(child: FakeElement): FakeElement {
    child.parentNode = this;
    child.isConnected = this.isConnected;
    this.children.push(child);
    return child;
  }

  removeChild(child: FakeElement): FakeElement {
    this.children = this.children.filter((item) => item !== child);
    child.parentNode = null;
    child.isConnected = false;
    return child;
  }

  replaceChildren(): void {
    for (const child of this.children) {
      child.parentNode = null;
      child.isConnected = false;
    }
    this.children = [];
  }

  remove(): void {
    if (this.parentNode) {
      this.parentNode.removeChild(this);
    } else {
      this.isConnected = false;
    }
  }
}

function createFakeRecaptchaEnvironment() {
  const renderedElements = new WeakSet<object>();
  let createCount = 0;
  let renderCount = 0;
  let clearCount = 0;
  let nextWidgetId = 1;
  const latestOptionsByVerifier: CreateRecaptchaVerifierOptions[] = [];

  const createManager = (
    renderHook?: (ctx: {
      attempt: number;
      slot: HTMLElement;
    }) => Promise<void> | void
  ) => {
    const manager = new PhoneRecaptchaManager((slotElement, options) => {
      const attempt = ++createCount;
      latestOptionsByVerifier.push(options);
      let destroyed = false;

      return {
        async render(): Promise<number> {
          if (destroyed) {
            throw new Error('auth/internal-error');
          }
          if (renderHook) {
            await renderHook({ attempt, slot: slotElement });
          }
          // Simulate Google grecaptcha rejecting duplicate render on the same DOM element.
          if (renderedElements.has(slotElement)) {
            throw new Error('reCAPTCHA has already been rendered in this element');
          }
          renderedElements.add(slotElement);
          renderCount += 1;
          return nextWidgetId++;
        },
        clear(): void {
          if (destroyed) {
            throw new Error('auth/internal-error');
          }
          destroyed = true;
          clearCount += 1;
          // Intentionally mirrors Firebase's invisible-mode clear() quirk:
          // slotElement remains marked in `renderedElements`.
        },
      };
    });

    return manager;
  };

  return {
    createManager,
    latestOptionsByVerifier,
    stats: () => ({ createCount, renderCount, clearCount }),
  };
}

test('reuses a single RecaptchaVerifier across repeated Send OTP, Resend OTP, and Change Number actions', async () => {
  const env = createFakeRecaptchaEnvironment();
  const manager = env.createManager();
  const host = new FakeElement() as unknown as HTMLElement;

  const first = await manager.ensureVerifier(host);
  const second = await manager.ensureVerifier(host);
  const third = await manager.ensureVerifier(host);

  assert.equal(first, second);
  assert.equal(second, third);
  assert.deepEqual(env.stats(), {
    createCount: 1,
    renderCount: 1,
    clearCount: 0,
  });
});

test('handles concurrent Send OTP calls with a single-flight render lock', async () => {
  const env = createFakeRecaptchaEnvironment();
  let releaseRender: (() => void) | null = null;
  const manager = env.createManager(
    () =>
      new Promise<void>((resolve) => {
        releaseRender = resolve;
      })
  );
  const host = new FakeElement() as unknown as HTMLElement;

  const p1 = manager.ensureVerifier(host);
  const p2 = manager.ensureVerifier(host);

  assert.equal(env.stats().createCount, 1);
  assert.ok(releaseRender);
  releaseRender();

  const [v1, v2] = await Promise.all([p1, p2]);
  assert.equal(v1, v2);
  assert.deepEqual(env.stats(), {
    createCount: 1,
    renderCount: 1,
    clearCount: 0,
  });
});

test('recovers cleanly after invalidation without triggering "already been rendered in this element"', async () => {
  const env = createFakeRecaptchaEnvironment();
  const manager = env.createManager();
  const host = new FakeElement() as unknown as HTMLElement;

  const v1 = await manager.ensureVerifier(host);
  manager.invalidateForHost(host);

  const v2 = await manager.ensureVerifier(host);
  assert.notEqual(v1, v2);
  assert.deepEqual(env.stats(), {
    createCount: 2,
    renderCount: 2,
    clearCount: 1,
  });
});

test('handles expired-callback by notifying caller and cleanly re-creating on next attempt', async () => {
  const env = createFakeRecaptchaEnvironment();
  const manager = env.createManager();
  const host = new FakeElement() as unknown as HTMLElement;
  let expiredNotifications = 0;

  const v1 = await manager.ensureVerifier(host, {
    onExpired: () => {
      expiredNotifications += 1;
    },
  });

  env.latestOptionsByVerifier[0]?.onExpired();
  assert.equal(expiredNotifications, 1);
  assert.equal(manager.hasActiveVerifierForHost(host), false);

  const v2 = await manager.ensureVerifier(host);
  assert.notEqual(v1, v2);
  assert.deepEqual(env.stats(), {
    createCount: 2,
    renderCount: 2,
    clearCount: 1,
  });
});

test('handles React StrictMode unmount/remount while async render is in flight', async () => {
  const env = createFakeRecaptchaEnvironment();
  let releaseFirstRender: (() => void) | null = null;
  const manager = env.createManager(({ attempt }) => {
    if (attempt === 1) {
      return new Promise<void>((resolve) => {
        releaseFirstRender = resolve;
      });
    }
    return undefined;
  });

  const hostMount1 = new FakeElement() as unknown as HTMLElement;
  const mount1Promise = manager.ensureVerifier(hostMount1);

  // StrictMode unmounts mount 1 before async script/render completes.
  manager.disposeForHost(hostMount1);
  assert.ok(releaseFirstRender);
  releaseFirstRender();

  await assert.rejects(mount1Promise, RecaptchaLifecycleAbortedError);

  const hostMount2 = new FakeElement() as unknown as HTMLElement;
  const v2 = await manager.ensureVerifier(hostMount2);
  assert.ok(v2);
  assert.equal(manager.hasActiveVerifierForHost(hostMount2), true);
  assert.equal(env.stats().clearCount, 1);
});

test('clears and isolates verifiers when switching between desktop and mobile host elements', async () => {
  const env = createFakeRecaptchaEnvironment();
  const manager = env.createManager();
  const desktopHost = new FakeElement() as unknown as HTMLElement;
  const mobileHost = new FakeElement() as unknown as HTMLElement;

  const desktopVerifier = await manager.ensureVerifier(desktopHost);
  assert.equal(manager.hasActiveVerifierForHost(desktopHost), true);

  // Viewport switches across breakpoint -> desktop unmounts and mobile renders.
  manager.disposeForHost(desktopHost);
  assert.equal(manager.hasActiveVerifierForHost(desktopHost), false);

  const mobileVerifier = await manager.ensureVerifier(mobileHost);
  assert.notEqual(desktopVerifier, mobileVerifier);
  assert.equal(manager.hasActiveVerifierForHost(mobileHost), true);
  assert.deepEqual(env.stats(), {
    createCount: 2,
    renderCount: 2,
    clearCount: 1,
  });
});

test('formats +91 numbers in exact E.164 format for Firebase test phone numbers and validates 6-digit OTPs', () => {
  assert.equal(validateCountryMobile('+91', '82088 75189', true), null);
  assert.equal(formatE164Phone('+91', '82088 75189'), '+918208875189');
  assert.equal(validateOtpCode('123456'), null);
  assert.notEqual(validateOtpCode('12345'), null);
});
