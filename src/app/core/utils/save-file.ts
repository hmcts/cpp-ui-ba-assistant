// Downloads a file the app made itself. The object URL is freed straight after the click: the
// browser has already taken the file.
export const saveFile = (doc: Document, fileName: string, file: Blob): void => {
  const url = URL.createObjectURL(file);
  const link = doc.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
};
