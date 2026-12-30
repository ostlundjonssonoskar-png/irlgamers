type ChannelAvatarProps = {
  name: string;
  src?: string | null;
  size?: "sm" | "md" | "lg";
};

const SIZES = {
  sm: "h-8 w-8 text-xs",
  md: "h-12 w-12 text-sm",
  lg: "h-20 w-20 text-2xl",
};

export function ChannelAvatar({ name, src, size = "md" }: ChannelAvatarProps) {
  const initials = name.trim().slice(0, 1).toUpperCase() || "?";
  if (src) {
    return (
      <img
        src={src}
        alt=""
        className={`${SIZES[size]} rounded-full object-cover ring-2 ring-[#1c2c56]`}
      />
    );
  }
  return (
    <span
      className={`${SIZES[size]} inline-flex items-center justify-center rounded-full bg-[#2f7bff] font-bold text-white`}
    >
      {initials}
    </span>
  );
}
