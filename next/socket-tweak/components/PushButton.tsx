type PushButtonProps = {
  children: React.ReactNode;
  color?: "blue" | "red" | "green" | "purple";
} & React.ButtonHTMLAttributes<HTMLButtonElement>;

export function PushButton({
  children,
  color = "blue",
  className = "",
  ...props
}: PushButtonProps) {
  return (
    <button
      {...props}
      className={`pushable ${color} ${className}`}
    >
      <span className="btn-shadow" />
      <span className="edge" />
      <span className="front">{children}</span>
    </button>
  );
}