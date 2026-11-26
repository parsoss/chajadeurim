const MAX_UPLOAD_BYTES = 700 * 1024;
const MAX_IMAGE_EDGE = 1920;

export async function preparePostImage(file: File): Promise<File> {
  if (file.size <= MAX_UPLOAD_BYTES) return file;

  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  try {
    const longestEdge = Math.max(bitmap.width, bitmap.height);
    let scale = Math.min(1, MAX_IMAGE_EDGE / longestEdge);

    for (let sizePass = 0; sizePass < 5; sizePass += 1) {
      const width = Math.max(1, Math.round(bitmap.width * scale));
      const height = Math.max(1, Math.round(bitmap.height * scale));
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext("2d");
      if (!context) throw new Error("이미지 처리 화면을 만들지 못했습니다.");
      context.drawImage(bitmap, 0, 0, width, height);

      for (const quality of [0.82, 0.68, 0.54, 0.42]) {
        const blob = await canvasToBlob(canvas, quality);
        if (blob.size <= MAX_UPLOAD_BYTES) {
          return new File([blob], `${fileBaseName(file.name)}.webp`, {
            type: "image/webp",
            lastModified: file.lastModified,
          });
        }
      }

      scale *= 0.75;
    }
  } finally {
    bitmap.close();
  }

  throw new Error("사진 용량을 줄이지 못했습니다. 다른 사진을 선택해 주세요.");
}

function canvasToBlob(canvas: HTMLCanvasElement, quality: number) {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) =>
        blob
          ? resolve(blob)
          : reject(new Error("사진을 변환하지 못했습니다.")),
      "image/webp",
      quality,
    );
  });
}

function fileBaseName(filename: string): string {
  return filename.replace(/\.[^.]+$/, "") || "photo";
}
