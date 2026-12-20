import { useState } from "react";
import { Flame } from "lucide-react";

/** A bounded media slot: intrinsic photo dimensions never participate in card sizing. */
export function CandleMedia({ src, name, code }: { src: string | null; name: string; code?: string }) {
  const [failed, setFailed] = useState<string | null>(null);
  return <div className="model-image">
    {src && failed !== src ? <img src={src} alt={name} loading="lazy" decoding="async" onError={() => setFailed(src)} /> :
      <div className="candle-illustration" aria-label="Sin fotografía"><Flame size={48} aria-hidden="true"/><span/></div>}
    {code && <span className="badge">{code}</span>}
  </div>;
}
