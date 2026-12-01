// A data URL stays readable when Safari remounts a card or returns from the photo picker.
export function readCardImage(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => typeof reader.result === 'string' ? resolve(reader.result) : reject(Error('無法讀取卡圖'));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

export async function importCardPhoto(file: File) {
  const image = new Blob([await file.arrayBuffer()], { type: file.type });
  const preview = new Image();
  preview.src = URL.createObjectURL(image);
  try { await preview.decode(); }
  finally { URL.revokeObjectURL(preview.src); }
  return image;
}
