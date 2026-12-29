type SiteChromeProps = {
  header: React.ReactNode;
  footer: React.ReactNode;
  children: React.ReactNode;
};

export function SiteChrome({ header, footer, children }: SiteChromeProps) {
  return (
    <>
      {header}
      <div className="flex flex-1 flex-col">{children}</div>
      {footer}
    </>
  );
}
