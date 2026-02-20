import { useState } from 'react';
import { computeSHA256 } from '../hooks/useNotarization';

interface Props {
  onHashComputed: (hash: string) => void;
  label?: string;
}

export function DocumentUpload({ onHashComputed, label = 'Upload Document (PDF)' }: Props) {
  const [fileName, setFileName] = useState<string | null>(null);
  const [hash, setHash] = useState<string | null>(null);
  const [computing, setComputing] = useState(false);

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setFileName(file.name);
    setComputing(true);
    const h = await computeSHA256(file);
    setHash(h);
    setComputing(false);
    onHashComputed(h);
  }

  return (
    <div className="space-y-2">
      <label className="block text-sm font-medium text-gray-700">{label}</label>
      <input
        type="file"
        accept=".pdf,.doc,.docx,.png,.jpg"
        onChange={handleFile}
        className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded file:border-0 file:text-sm file:font-semibold file:bg-emerald-50 file:text-emerald-700 hover:file:bg-emerald-100"
      />
      {computing && <p className="text-xs text-amber-600">Computing SHA-256...</p>}
      {hash && (
        <div className="text-xs space-y-1">
          <p className="text-gray-500">File: {fileName}</p>
          <p className="font-mono text-gray-400 break-all">SHA-256: {hash}</p>
        </div>
      )}
    </div>
  );
}
