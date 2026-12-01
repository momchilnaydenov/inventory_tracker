// Unlike a layout, a template is re-created on every navigation, so each page
// gets the same short fade-up when it opens.
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="animate-fade-up">{children}</div>;
}
