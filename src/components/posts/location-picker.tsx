"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { MapPin, Search } from "lucide-react";
import { Input } from "@/components/ui/input";

type PlaceResult = {
  id: string;
  place_name: string;
  address_name: string;
  road_address_name: string;
  x: string;
  y: string;
};

type LatLng = { getLat(): number; getLng(): number };
type Map = { setCenter(position: LatLng): void };
type Marker = { setPosition(position: LatLng): void };
type AddressResult = {
  address?: { address_name?: string };
  road_address?: { address_name?: string; building_name?: string } | null;
};

type KakaoMaps = {
  load(callback: () => void): void;
  Map: new (node: HTMLElement, options: { center: LatLng; level: number }) => Map;
  LatLng: new (latitude: number, longitude: number) => LatLng;
  Marker: new (options: { map: Map; position: LatLng }) => Marker;
  event: {
    addListener(
      target: Map,
      event: "click",
      callback: (event: { latLng: LatLng }) => void,
    ): void;
  };
  services: {
    Places: new () => {
      keywordSearch(
        keyword: string,
        callback: (results: PlaceResult[], status: string) => void,
        options?: { x: number; y: number; radius: number },
      ): void;
    };
    Geocoder: new () => {
      coord2Address(
        longitude: number,
        latitude: number,
        callback: (results: AddressResult[], status: string) => void,
      ): void;
    };
    Status: { OK: string };
  };
};

declare global {
  interface Window {
    kakao?: { maps: KakaoMaps };
  }
}

const KAIST = { latitude: 36.3721, longitude: 127.3604 };
const KAKAO_MAP_SCRIPT_ATTRIBUTE = "data-chaja-kakao-map-sdk";

export function LocationPicker({
  apiKey,
  initialName,
  initialLatitude,
  initialLongitude,
  photoLocation,
  invalid,
}: {
  apiKey?: string;
  initialName?: string;
  initialLatitude?: number | null;
  initialLongitude?: number | null;
  photoLocation?: {
    latitude: number;
    longitude: number;
    revision: number;
  };
  invalid: boolean;
}) {
  const [name, setName] = useState(initialName ?? "");
  const [latitude, setLatitude] = useState<number | null>(
    initialLatitude ?? null,
  );
  const [longitude, setLongitude] = useState<number | null>(
    initialLongitude ?? null,
  );
  const [results, setResults] = useState<PlaceResult[]>([]);
  const [searchMessage, setSearchMessage] = useState("");
  const [mapReady, setMapReady] = useState(false);
  const mapNode = useRef<HTMLDivElement>(null);
  const map = useRef<Map | null>(null);
  const marker = useRef<Marker | null>(null);
  const geocodeRequest = useRef(0);
  const manuallyEdited = useRef(
    Boolean(initialName || initialLatitude != null || initialLongitude != null),
  );

  const fillAddress = useCallback(
    (nextLatitude: number, nextLongitude: number) => {
      const maps = window.kakao?.maps;
      if (!maps) return;
      const request = ++geocodeRequest.current;
      const geocoder = new maps.services.Geocoder();
      geocoder.coord2Address(nextLongitude, nextLatitude, (items, status) => {
        if (request !== geocodeRequest.current) return;
        if (status !== maps.services.Status.OK) return;
        const result = items[0];
        const address =
          result?.road_address?.building_name ||
          result?.road_address?.address_name ||
          result?.address?.address_name;
        if (address) setName(address);
      });
    },
    [],
  );

  const selectCoordinates = useCallback((position: LatLng) => {
    setLatitude(position.getLat());
    setLongitude(position.getLng());
    marker.current?.setPosition(position);
    map.current?.setCenter(position);
  }, []);

  const initializeMap = useCallback(() => {
    const maps = window.kakao?.maps;
    if (!maps || !mapNode.current || map.current) return;
    const center = new maps.LatLng(
      latitude ?? initialLatitude ?? KAIST.latitude,
      longitude ?? initialLongitude ?? KAIST.longitude,
    );
    const instance = new maps.Map(mapNode.current, { center, level: 4 });
    const mapMarker = new maps.Marker({ map: instance, position: center });
    maps.event.addListener(instance, "click", (event) => {
      manuallyEdited.current = true;
      selectCoordinates(event.latLng);
      fillAddress(event.latLng.getLat(), event.latLng.getLng());
    });
    map.current = instance;
    marker.current = mapMarker;
    setMapReady(true);
  }, [
    fillAddress,
    initialLatitude,
    initialLongitude,
    latitude,
    longitude,
    selectCoordinates,
  ]);

  useEffect(() => {
    if (!apiKey) return;

    const loadMap = () => window.kakao?.maps.load(initializeMap);
    if (window.kakao?.maps) {
      loadMap();
      return;
    }

    let script = document.querySelector<HTMLScriptElement>(
      `script[${KAKAO_MAP_SCRIPT_ATTRIBUTE}]`,
    );
    const handleLoad = () => {
      if (script) script.dataset.loaded = "true";
      loadMap();
    };
    const handleError = () => {
      setSearchMessage(
        "지도를 불러오지 못했습니다. 장소명을 직접 입력해 주세요.",
      );
    };

    let isNewScript = false;
    if (!script) {
      isNewScript = true;
      script = document.createElement("script");
      script.src = `https://dapi.kakao.com/v2/maps/sdk.js?appkey=${encodeURIComponent(apiKey)}&autoload=false&libraries=services`;
      script.async = true;
      script.setAttribute(KAKAO_MAP_SCRIPT_ATTRIBUTE, "true");
    }
    const sdkScript = script;

    if (sdkScript.dataset.loaded === "true") {
      handleLoad();
      return;
    }

    sdkScript.addEventListener("load", handleLoad);
    sdkScript.addEventListener("error", handleError);
    if (isNewScript) document.head.appendChild(sdkScript);
    return () => {
      sdkScript.removeEventListener("load", handleLoad);
      sdkScript.removeEventListener("error", handleError);
    };
  }, [apiKey, initializeMap]);

  useEffect(() => {
    if (!photoLocation || manuallyEdited.current) return;
    const { latitude: nextLatitude, longitude: nextLongitude } = photoLocation;
    setLatitude(nextLatitude);
    setLongitude(nextLongitude);
    setName("사진 촬영 위치");

    const maps = window.kakao?.maps;
    if (!maps || !mapReady) return;
    const position = new maps.LatLng(nextLatitude, nextLongitude);
    marker.current?.setPosition(position);
    map.current?.setCenter(position);
    fillAddress(nextLatitude, nextLongitude);
  }, [fillAddress, mapReady, photoLocation]);

  function searchPlaces() {
    const maps = window.kakao?.maps;
    const keyword = name.trim();
    if (!maps || !keyword) return;
    const places = new maps.services.Places();
    places.keywordSearch(
      `KAIST ${keyword}`,
      (items, status) => {
        if (status === maps.services.Status.OK) {
          setResults(items.slice(0, 5));
          setSearchMessage("");
        } else {
          setResults([]);
          setSearchMessage("검색 결과가 없습니다. 장소명을 직접 입력해 주세요.");
        }
      },
      { x: KAIST.longitude, y: KAIST.latitude, radius: 20000 },
    );
  }

  function selectPlace(place: PlaceResult) {
    const maps = window.kakao?.maps;
    if (!maps) return;
    manuallyEdited.current = true;
    geocodeRequest.current += 1;
    setName(place.place_name);
    selectCoordinates(new maps.LatLng(Number(place.y), Number(place.x)));
    setResults([]);
  }

  return (
    <div className="location-picker">
      <div className="location-search-row">
        <Input
          id="locationName"
          name="locationName"
          required
          maxLength={100}
          value={name}
          onChange={(event) => {
            manuallyEdited.current = true;
            geocodeRequest.current += 1;
            setName(event.target.value);
          }}
          placeholder="예: 중앙도서관 1층"
          className="post-input"
          aria-invalid={invalid}
        />
        {apiKey ? (
          <button type="button" onClick={searchPlaces}>
            <Search aria-hidden="true" />
            장소 검색
          </button>
        ) : null}
      </div>
      <input type="hidden" name="latitude" value={latitude ?? ""} />
      <input type="hidden" name="longitude" value={longitude ?? ""} />
      {apiKey ? (
        <>
          <div ref={mapNode} className="location-map" aria-label="위치 선택 지도" />
          <p className="location-map-hint">
            <MapPin aria-hidden="true" /> 검색 결과를 고르거나 지도를 눌러 정확한
            위치를 지정할 수 있습니다.
          </p>
          {results.length ? (
            <ul className="location-results">
              {results.map((place) => (
                <li key={place.id}>
                  <button type="button" onClick={() => selectPlace(place)}>
                    <strong>{place.place_name}</strong>
                    <span>{place.road_address_name || place.address_name}</span>
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
          {searchMessage ? <p className="location-search-message">{searchMessage}</p> : null}
        </>
      ) : null}
    </div>
  );
}
