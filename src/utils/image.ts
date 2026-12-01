interface DetectedBarcode {
  rawValue?: string;
}

interface BarcodeDetectorInstance {
  detect: (source: ImageBitmapSource) => Promise<DetectedBarcode[]>;
}

interface BarcodeDetectorConstructor {
  new (options?: { formats?: string[] }): BarcodeDetectorInstance;
}

export async function compressImageFile(
  file: File,
  maxDimension = 1000,
  quality = 0.84
): Promise<string> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('이미지를 불러올 수 없습니다.'));
      image.src = objectUrl;
    });

    let { width, height } = img;
    if (width > maxDimension || height > maxDimension) {
      if (width >= height) {
        height = Math.round((height * maxDimension) / width);
        width = maxDimension;
      } else {
        width = Math.round((width * maxDimension) / height);
        height = maxDimension;
      }
    }

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Canvas 2D 컨텍스트를 사용할 수 없습니다.');
    }

    // 투명 PNG 바코드가 검정 배경으로 변하지 않도록 흰 배경 채우기
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);

    return canvas.toDataURL('image/jpeg', quality);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export async function detectBarcodeFromFile(file: File): Promise<string | null> {
  const win = window as unknown as { BarcodeDetector?: BarcodeDetectorConstructor };
  if (!win.BarcodeDetector) return null;

  try {
    const detector = new win.BarcodeDetector({
      formats: ['code_128', 'ean_13', 'ean_8', 'qr_code', 'upc_a', 'upc_e', 'code_39', 'itf'],
    });
    const bitmap = await createImageBitmap(file);
    try {
      const results = await detector.detect(bitmap);
      const raw = results.find((r) => r.rawValue && r.rawValue.trim().length > 0)?.rawValue;
      return raw ? raw.trim() : null;
    } finally {
      bitmap.close();
    }
  } catch {
    return null;
  }
}
