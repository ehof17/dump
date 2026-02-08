// pageScrapers will scrape game info from a site
// So scraping football reference is a site scraper's job
// But scraping the fantasy points from the site is the page scraper's job

export abstract class PageScraper<TMetadata extends object> {
  abstract siteName: string;
  abstract parseMetadata(html: string): Promise<TMetadata[]>;

  filterRestrictions(
    items: TMetadata[],
    restrictions: Partial<Record<keyof TMetadata, string | number>>
  ): TMetadata[] {
    if (!items || items.length === 0) {
      return items;
    }

    // Discover allowed keys from the first item
    const allowedKeys = new Set<keyof TMetadata>(
      Object.keys(
        items[0] as Record<string, unknown>
      ) as (keyof TMetadata)[]
    );

    // Validate restriction keys exist on the metadata
    for (const key of Object.keys(restrictions) as (keyof TMetadata)[]) {
      if (!allowedKeys.has(key)) {
        throw new Error(
          `Invalid restriction key "${String(key)}" for ${this.siteName} scraper.`
        );
      }
    }

    // Apply filtering
    return items.filter((item) =>
      (Object.entries(restrictions) as [keyof TMetadata, string | number][])
        .every(([key, value]) => {
          if (value == null) return true;
          return (item as any)[key] === value;
        })
    );
  }
}
