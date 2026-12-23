import { NAGPUR_CENTER_LAT, NAGPUR_CENTER_LNG } from '@/data/nagpurCartography';
import {
  classifyGoogleMapsError,
  getGlobalGoogleMapsIssue,
  isGoogleMapsKeyConfigured,
  loadGoogleMapsApi,
  reportGoogleMapsIssue,
} from '@/services/googleMapsLoader';
import type { LatLngTuple } from '@/types/parking';

export interface GooglePlaceSuggestion {
  placeId: string;
  primaryText: string;
  secondaryText: string;
  description: string;
  rawPrediction?: google.maps.places.PlacePrediction;
}

export interface GoogleSelectedPlace {
  placeId: string;
  title: string;
  address: string;
  coordinates: LatLngTuple;
}

const predictionCache = new Map<string, GooglePlaceSuggestion[]>();
let autocompleteService: google.maps.places.AutocompleteService | null = null;
let placesService: google.maps.places.PlacesService | null = null;
let activeSessionToken: google.maps.places.AutocompleteSessionToken | null = null;

function getOrCreateSessionToken(mapsApi: typeof google.maps): google.maps.places.AutocompleteSessionToken | undefined {
  if (!mapsApi.places?.AutocompleteSessionToken) return undefined;
  if (!activeSessionToken) {
    activeSessionToken = new mapsApi.places.AutocompleteSessionToken();
  }
  return activeSessionToken;
}

function getPlacesService(mapsApi: typeof google.maps): google.maps.places.PlacesService | null {
  if (!mapsApi.places?.PlacesService) return null;
  if (!placesService && typeof document !== 'undefined') {
    placesService = new mapsApi.places.PlacesService(document.createElement('div'));
  }
  return placesService;
}

export function clearPlacesSessionToken(): void {
  activeSessionToken = null;
}

export async function searchNagpurPlacesAutocomplete(
  query: string
): Promise<{ suggestions: GooglePlaceSuggestion[]; warning: string | null }> {
  const normalized = query.trim();
  if (normalized.length < 3) {
    return { suggestions: [], warning: null };
  }

  if (!isGoogleMapsKeyConfigured()) {
    return { suggestions: [], warning: null };
  }

  const existingIssue = getGlobalGoogleMapsIssue();
  if (
    existingIssue &&
    (existingIssue.code === 'QUOTA_EXHAUSTED' ||
      existingIssue.code === 'AUTH_FAILURE')
  ) {
    return { suggestions: [], warning: existingIssue.message };
  }

  const cacheKey = normalized.toLowerCase();
  const cached = predictionCache.get(cacheKey);
  if (cached) {
    return { suggestions: cached, warning: null };
  }

  try {
    const mapsApi = await loadGoogleMapsApi();
    const placesLib = mapsApi.importLibrary
      ? ((await mapsApi.importLibrary('places')) as google.maps.PlacesLibrary)
      : mapsApi.places;

    const sessionToken = getOrCreateSessionToken(mapsApi);

    // Prefer Places API (New) AutocompleteSuggestion when available on the Demo Key.
    const AutocompleteSuggestionCtor = (
      placesLib as unknown as {
        AutocompleteSuggestion?: {
          fetchAutocompleteSuggestions: (request: {
            input: string;
            sessionToken?: google.maps.places.AutocompleteSessionToken;
            locationBias?: { center: { lat: number; lng: number }; radius: number };
            includedRegionCodes?: string[];
          }) => Promise<{
            suggestions: Array<{
              placePrediction?: google.maps.places.PlacePrediction;
            }>;
          }>;
        };
      }
    )?.AutocompleteSuggestion;

    if (AutocompleteSuggestionCtor?.fetchAutocompleteSuggestions) {
      const response = await AutocompleteSuggestionCtor.fetchAutocompleteSuggestions({
        input: normalized,
        sessionToken,
        locationBias: {
          center: { lat: NAGPUR_CENTER_LAT, lng: NAGPUR_CENTER_LNG },
          radius: 22000,
        },
        includedRegionCodes: ['in'],
      });

      const mapped: GooglePlaceSuggestion[] = (response.suggestions ?? [])
        .map((entry) => entry.placePrediction)
        .filter((pred): pred is google.maps.places.PlacePrediction => Boolean(pred))
        .slice(0, 5)
        .map((pred) => {
          const primaryText =
            pred.mainText?.text || pred.text?.text || 'Nagpur Location';
          const secondaryText = pred.secondaryText?.text || 'Nagpur, Maharashtra';
          return {
            placeId: pred.placeId,
            primaryText,
            secondaryText,
            description: pred.text?.text || `${primaryText}, ${secondaryText}`,
            rawPrediction: pred,
          };
        });

      predictionCache.set(cacheKey, mapped);
      return { suggestions: mapped, warning: null };
    }

    // Fallback to classic AutocompleteService if AutocompleteSuggestion isn't exposed.
    if (!autocompleteService && placesLib?.AutocompleteService) {
      autocompleteService = new placesLib.AutocompleteService();
    }
    if (!autocompleteService) {
      return { suggestions: [], warning: null };
    }

    const legacyPredictions = await new Promise<google.maps.places.AutocompletePrediction[]>(
      (resolve, reject) => {
        autocompleteService!.getPlacePredictions(
          {
            input: normalized,
            sessionToken,
            componentRestrictions: { country: 'in' },
            locationBias: {
              center: { lat: NAGPUR_CENTER_LAT, lng: NAGPUR_CENTER_LNG },
              radius: 22000,
            } as unknown as google.maps.CircleLiteral,
          },
          (results, status) => {
            if (
              status === mapsApi.places.PlacesServiceStatus.OK ||
              status === mapsApi.places.PlacesServiceStatus.ZERO_RESULTS
            ) {
              resolve(results ?? []);
            } else {
              reject(new Error(`Places prediction status: ${status}`));
            }
          }
        );
      }
    );

    const mappedLegacy: GooglePlaceSuggestion[] = legacyPredictions
      .slice(0, 5)
      .map((item) => ({
        placeId: item.place_id,
        primaryText: item.structured_formatting?.main_text || item.description,
        secondaryText:
          item.structured_formatting?.secondary_text || 'Nagpur, Maharashtra',
        description: item.description,
      }));

    predictionCache.set(cacheKey, mappedLegacy);
    return { suggestions: mappedLegacy, warning: null };
  } catch (err) {
    const classified = classifyGoogleMapsError(err);
    if (
      classified.code === 'QUOTA_EXHAUSTED' ||
      classified.code === 'AUTH_FAILURE'
    ) {
      reportGoogleMapsIssue(classified);
    }
    return { suggestions: [], warning: classified.message };
  }
}

export async function resolveGooglePlaceSelection(
  suggestion: GooglePlaceSuggestion
): Promise<GoogleSelectedPlace> {
  const mapsApi = await loadGoogleMapsApi();

  try {
    if (suggestion.rawPrediction?.toPlace) {
      const place = suggestion.rawPrediction.toPlace();
      await place.fetchFields({
        fields: ['displayName', 'formattedAddress', 'location'],
      });
      const loc = place.location;
      if (loc) {
        clearPlacesSessionToken();
        return {
          placeId: suggestion.placeId,
          title: place.displayName || suggestion.primaryText,
          address: place.formattedAddress || suggestion.secondaryText,
          coordinates: [loc.lat(), loc.lng()],
        };
      }
    }

    const svc = getPlacesService(mapsApi);
    if (!svc) {
      throw new Error('Google Places detail service unavailable.');
    }

    const detail = await new Promise<google.maps.places.PlaceResult>(
      (resolve, reject) => {
        svc.getDetails(
          {
            placeId: suggestion.placeId,
            sessionToken: activeSessionToken ?? undefined,
            fields: ['name', 'formatted_address', 'geometry.location'],
          },
          (result, status) => {
            if (
              status === mapsApi.places.PlacesServiceStatus.OK &&
              result?.geometry?.location
            ) {
              resolve(result);
            } else {
              reject(new Error(`Places details status: ${status}`));
            }
          }
        );
      }
    );

    clearPlacesSessionToken();
    return {
      placeId: suggestion.placeId,
      title: detail.name || suggestion.primaryText,
      address: detail.formatted_address || suggestion.secondaryText,
      coordinates: [
        detail.geometry!.location!.lat(),
        detail.geometry!.location!.lng(),
      ],
    };
  } catch (err) {
    const classified = classifyGoogleMapsError(err);
    if (
      classified.code === 'QUOTA_EXHAUSTED' ||
      classified.code === 'AUTH_FAILURE'
    ) {
      reportGoogleMapsIssue(classified);
    }
    throw classified;
  }
}
