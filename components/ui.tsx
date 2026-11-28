"use client";

import { ButtonHTMLAttributes, InputHTMLAttributes, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";
import { motion } from "framer-motion";

const base =
  "w-full rounded-xl border border-border bg-white min-h-11 px-4 py-2.5 text-base text-fg placeholder:text-fg-muted/70 focus:outline-none focus:ring-2 focus:ring-terracotta/40 focus:border-terracotta transition-shadow";

export function Input(props: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={`${base} ${props.className ?? ""}`} />;
}

export function Select(props: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} className={`${base} ${props.className ?? ""}`} />;
}

export function Textarea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...props} className={`${base} ${props.className ?? ""}`} />;
}

export function Label({ children }: { children: React.ReactNode }) {
  return <label className="mb-2 block text-sm font-medium text-fg">{children}</label>;
}

export function PrimaryButton({
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <motion.button
      whileHover={{ scale: 1.01 }}
      whileTap={{ scale: 0.97 }}
      {...(props as any)}
      className={`inline-flex items-center justify-center min-h-11 rounded-full bg-terracotta px-5 py-2.5 text-base font-medium text-white shadow-sm transition-colors hover:bg-terracotta-dark disabled:opacity-50 ${className ?? ""}`}
    />
  );
}

export function SecondaryButton({
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <motion.button
      whileHover={{ scale: 1.01 }}
      whileTap={{ scale: 0.97 }}
      {...(props as any)}
      className={`inline-flex items-center justify-center min-h-11 rounded-full border border-border bg-white px-5 py-2.5 text-base font-medium text-fg transition-colors hover:bg-card-alt disabled:opacity-50 ${className ?? ""}`}
    />
  );
}

export function DangerButton({
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <motion.button
      whileHover={{ scale: 1.01 }}
      whileTap={{ scale: 0.97 }}
      {...(props as any)}
      className={`inline-flex items-center justify-center min-h-11 rounded-full bg-brick px-5 py-2.5 text-base font-medium text-white shadow-sm transition-colors hover:bg-brick-dark disabled:opacity-50 ${className ?? ""}`}
    />
  );
}

export function Card({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: "easeOut" }}
      className={`rounded-2xl border border-border/80 bg-card p-4 sm:p-5 shadow-sm hover:shadow-md transition-all ${className ?? ""}`}
    >
      {children}
    </motion.div>
  );
}

