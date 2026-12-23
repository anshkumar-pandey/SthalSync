export interface RecaptchaVerifierHandle {
  render(): Promise<number>;
  clear(): void;
}

export interface CreateRecaptchaVerifierOptions {
  size: 'invisible' | 'normal';
  onExpired: () => void;
  onError: (error?: unknown) => void;
}

export type RecaptchaVerifierFactory = (
  slotElement: HTMLElement,
  options: CreateRecaptchaVerifierOptions
) => RecaptchaVerifierHandle;

export interface PhoneRecaptchaEvents {
  onExpired?: () => void;
  onError?: (error?: unknown) => void;
}

export class RecaptchaLifecycleAbortedError extends Error {
  constructor(message = 'reCAPTCHA initialization was cancelled because the verification view changed.') {
    super(message);
    this.name = 'RecaptchaLifecycleAbortedError';
  }
}

interface ActiveRecaptchaEntry {
  host: HTMLElement;
  slot: HTMLElement;
  verifier: RecaptchaVerifierHandle;
  renderPromise: Promise<RecaptchaVerifierHandle> | null;
  rendered: boolean;
  disposed: boolean;
  invalidated: boolean;
  generation: number;
}

function isElementConnected(element: { isConnected?: boolean } | null | undefined): boolean {
  if (!element) return false;
  return element.isConnected !== false;
}

function clearElementChildren(element: HTMLElement): void {
  if (typeof element.replaceChildren === 'function') {
    element.replaceChildren();
    return;
  }
  while (element.firstChild) {
    element.removeChild(element.firstChild);
  }
}

function detachSlot(slot: HTMLElement): void {
  try {
    if (typeof slot.remove === 'function') {
      slot.remove();
      return;
    }
    if (slot.parentNode) {
      slot.parentNode.removeChild(slot);
    }
  } catch {
    // Ignore detached DOM nodes.
  }
}

function safeClearVerifier(verifier: RecaptchaVerifierHandle | null | undefined): void {
  if (!verifier) return;
  try {
    verifier.clear();
  } catch {
    // Firebase throws auth/internal-error if clear() is called more than once.
  }
}

/**
 * Manages a single Firebase RecaptchaVerifier lifecycle per DOM host container.
 *
 * Isolating the verifier inside an ephemeral child slot prevents Firebase's
 * invisible-mode clear() quirk (which leaves Google's widget bound on the
 * container node) from triggering "reCAPTCHA has already been rendered in this
 * element" across retries, resends, phone changes, or React StrictMode cycles.
 */
export class PhoneRecaptchaManager {
  private readonly factory: RecaptchaVerifierFactory;
  private active: ActiveRecaptchaEntry | null = null;
  private latestEvents: PhoneRecaptchaEvents | undefined;
  private generation = 0;

  constructor(factory: RecaptchaVerifierFactory) {
    this.factory = factory;
  }

  hasActiveVerifierForHost(host: HTMLElement | null): boolean {
    if (!host || !this.active) return false;
    return (
      this.active.host === host &&
      !this.active.disposed &&
      !this.active.invalidated &&
      isElementConnected(this.active.slot)
    );
  }

  async ensureVerifier(
    host: HTMLElement,
    events?: PhoneRecaptchaEvents
  ): Promise<RecaptchaVerifierHandle> {
    if (!host || !isElementConnected(host)) {
      throw new Error(
        'Mobile verification security container is not mounted. Retry in a moment.'
      );
    }

    this.latestEvents = events;

    if (this.active) {
      const sameHost = this.active.host === host;
      const usable =
        sameHost &&
        !this.active.disposed &&
        !this.active.invalidated &&
        isElementConnected(this.active.slot);

      if (!usable) {
        this.disposeEntry(this.active);
      } else if (this.active.renderPromise) {
        return this.active.renderPromise;
      } else if (this.active.rendered) {
        return this.active.verifier;
      }
    }

    clearElementChildren(host);
    const doc = host.ownerDocument ?? document;
    const slot = doc.createElement('div');
    slot.setAttribute('data-sthalsync-recaptcha-slot', 'true');
    host.appendChild(slot);

    const entryGeneration = ++this.generation;
    const entry: ActiveRecaptchaEntry = {
      host,
      slot,
      verifier: null as unknown as RecaptchaVerifierHandle,
      renderPromise: null,
      rendered: false,
      disposed: false,
      invalidated: false,
      generation: entryGeneration,
    };

    const verifier = this.factory(slot, {
      size: 'invisible',
      onExpired: () => {
        if (this.active !== entry || entry.disposed) return;
        entry.invalidated = true;
        this.latestEvents?.onExpired?.();
      },
      onError: (err?: unknown) => {
        if (this.active !== entry || entry.disposed) return;
        entry.invalidated = true;
        this.disposeEntry(entry);
        this.latestEvents?.onError?.(err);
      },
    });

    entry.verifier = verifier;
    this.active = entry;

    let rawRenderPromise: Promise<number>;
    try {
      rawRenderPromise = verifier.render();
    } catch (syncErr) {
      this.disposeEntry(entry);
      return Promise.reject(syncErr);
    }

    const renderPromise = rawRenderPromise
      .then(() => {
        const stillValid =
          this.active === entry &&
          this.generation === entryGeneration &&
          !entry.disposed &&
          !entry.invalidated &&
          isElementConnected(host) &&
          isElementConnected(slot);

        if (!stillValid) {
          safeClearVerifier(verifier);
          detachSlot(slot);
          if (this.active === entry) {
            this.active = null;
          }
          throw new RecaptchaLifecycleAbortedError();
        }

        entry.rendered = true;
        entry.renderPromise = null;
        return verifier;
      })
      .catch((err) => {
        if (this.active === entry) {
          this.disposeEntry(entry);
        } else {
          safeClearVerifier(verifier);
          detachSlot(slot);
        }
        throw err;
      });

    entry.renderPromise = renderPromise;
    return renderPromise;
  }

  invalidateForHost(host: HTMLElement | null): void {
    if (!host || !this.active || this.active.host !== host) return;
    this.disposeEntry(this.active);
  }

  disposeForHost(host: HTMLElement | null): void {
    if (!host || !this.active || this.active.host !== host) return;
    this.disposeEntry(this.active);
  }

  disposeAll(): void {
    if (!this.active) return;
    this.disposeEntry(this.active);
  }

  private disposeEntry(entry: ActiveRecaptchaEntry): void {
    if (entry.disposed) return;
    entry.disposed = true;
    entry.renderPromise = null;
    if (this.active === entry) {
      this.active = null;
      this.generation += 1;
    }
    safeClearVerifier(entry.verifier);
    detachSlot(entry.slot);
    if (entry.host && isElementConnected(entry.host)) {
      clearElementChildren(entry.host);
    }
  }
}
