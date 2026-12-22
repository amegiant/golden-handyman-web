// The four post lists repeat what the blog already shows. Visitors can open
// them and search engines can follow their links, but only articles are listed.
export const listed = (path: string) => !path.startsWith("/category/");
