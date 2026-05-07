// Subject JSON download + upload helpers. Browser-only — no backend.

export function downloadSubjectJson(subject) {
  const blob = new Blob([JSON.stringify(subject, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${subject.id || 'subject'}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  // Revoke after a tick so Firefox/Safari have time to start the download.
  setTimeout(() => URL.revokeObjectURL(url), 0);
}

export function readJsonFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        resolve(JSON.parse(reader.result));
      } catch (e) {
        reject(new Error('File is not valid JSON: ' + e.message));
      }
    };
    reader.onerror = () => reject(new Error('Could not read file'));
    reader.readAsText(file);
  });
}
