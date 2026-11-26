export type PhotoMetadata = {
  latitude: number | null;
  longitude: number | null;
  capturedAt: Date | null;
};

export async function readPhotoMetadata(
  files: readonly File[],
): Promise<PhotoMetadata> {
  const { gps, parse } = await import("exifr");
  let capturedAt: Date | null = null;

  for (const file of files) {
    const [coordinates, metadata] = await Promise.all([
      gps(file).catch(() => undefined),
      parse(file, ["DateTimeOriginal"]).catch(() => undefined),
    ]);
    const photoCapturedAt = validDate(metadata?.DateTimeOriginal);
    capturedAt ??= photoCapturedAt;

    if (
      validLatitude(coordinates?.latitude) &&
      validLongitude(coordinates?.longitude)
    ) {
      return {
        latitude: coordinates.latitude,
        longitude: coordinates.longitude,
        capturedAt: photoCapturedAt ?? capturedAt,
      };
    }
  }

  return { latitude: null, longitude: null, capturedAt };
}

export function toLocalDateTimeInput(date: Date): string {
  const year = date.getFullYear();
  const month = pad(date.getMonth() + 1);
  const day = pad(date.getDate());
  const hours = pad(date.getHours());
  const minutes = pad(date.getMinutes());
  return `${year}-${month}-${day}T${hours}:${minutes}`;
}

function validDate(value: unknown): Date | null {
  return value instanceof Date && Number.isFinite(value.getTime())
    ? value
    : null;
}

function validLatitude(value: unknown): value is number {
  return typeof value === "number" && value >= -90 && value <= 90;
}

function validLongitude(value: unknown): value is number {
  return typeof value === "number" && value >= -180 && value <= 180;
}

function pad(value: number): string {
  return String(value).padStart(2, "0");
}
