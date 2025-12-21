import React from "react";

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  className?: string;
  hover?: boolean;
}

export function Card({ children, className = "", hover = false, ...props }: CardProps) {
  return (
    <div
      className={`
        bg-[var(--card)] border border-[var(--card-border)] rounded-2xl
        shadow-sm
        ${hover ? "card-hover cursor-pointer" : ""}
        ${className}
      `}
      style={{
        boxShadow: hover ? "0 1px 3px 0 var(--card-shadow)" : "0 1px 2px 0 var(--card-shadow)",
      }}
      {...props}
    >
      {children}
    </div>
  );
}

export function CardHeader({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`px-6 py-5 border-b border-[var(--divider)] ${className}`}>
      {children}
    </div>
  );
}

export function CardContent({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return <div className={`px-6 py-5 ${className}`}>{children}</div>;
}

export function CardFooter({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`px-6 py-5 border-t border-[var(--divider)] bg-[var(--surface)] rounded-b-2xl ${className}`}>
      {children}
    </div>
  );
}

