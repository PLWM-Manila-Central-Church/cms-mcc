import RAW from './collections.generated.json';

/** Non-year collections (only EXT Building Construction ships). */
export const COLLECTIONS = RAW.map((collection) => ({
  ...collection,
  photos: collection.photos.map((photo, index) => ({
    ...photo,
    src: `/album/collections/${collection.id}/${photo.file}`,
    alt: `${collection.title} — photograph ${index + 1}`,
  })),
}));

export const collectionById = (id) => COLLECTIONS.find((collection) => collection.id === id);
