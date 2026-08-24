interface AvatarProps {
  name: string;
  size?: "sm" | "md" | "lg";
}

const sizeClasses = {
  sm: "size-8 text-xs",
  md: "size-10 text-sm",
  lg: "size-14 text-lg",
};

/** Avatar base: iniciales sobre fondo con color derivado del nombre. */
export const Avatar = ({ name, size = "md" }: AvatarProps) => {
  const initials = name
    .split(/\s+/)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const hue = [...name].reduce((acc, char) => acc + char.charCodeAt(0), 0) % 360;

  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-bold text-slate-900 ring-2 ring-slate-700 ${sizeClasses[size]}`}
      style={{ backgroundColor: `hsl(${hue} 70% 60%)` }}
    >
      {initials}
    </span>
  );
};
