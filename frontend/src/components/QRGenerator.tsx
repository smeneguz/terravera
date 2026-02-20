import { QRCodeSVG } from 'qrcode.react';

interface Props {
  objectId: string;
}

export function QRGenerator({ objectId }: Props) {
  const url = `${window.location.origin}/scan?id=${objectId}`;

  return (
    <div className="flex flex-col items-center gap-2 p-4 bg-white rounded-lg border">
      <QRCodeSVG value={url} size={160} />
      <p className="text-xs text-gray-400 font-mono break-all max-w-[200px] text-center">
        {objectId}
      </p>
    </div>
  );
}
