import { Icon } from "@/components/ui/icon";
import { Photo } from "@/components/ui/photo";

/** A pandit's photo in a rounded gold frame, with a green dot when online. */
export function PanditPhoto({
  src,
  size = 76,
  online = false,
  eager = false,
}: {
  src: string | null;
  size?: number;
  online?: boolean;
  eager?: boolean;
}) {
  return (
    <span
      className="relative block shrink-0 bg-gold-gradient p-0.5"
      style={{ width: size, height: size, borderRadius: size * 0.3 }}
    >
      <span
        className="block size-full overflow-hidden"
        style={{ borderRadius: size * 0.3 - 2 }}
      >
        <Photo
          src={src}
          sizes={`${size}px`}
          eager={eager}
          className="grid size-full place-items-center bg-ink-raised text-gold"
        >
          <Icon name="person_rounded" size={size * 0.47} />
        </Photo>
      </span>
      {online && (
        <span className="absolute -right-0.5 -bottom-0.5 size-4 rounded-full border-[3px] border-ink bg-online" />
      )}
    </span>
  );
}
