import thumbBlockchain from './thumb-blockchain.svg';
import thumbData from './thumb-data.svg';
import thumbWeb from './thumb-web.svg';

const CATEGORY_THUMBNAILS: Record<number, string> = {
  1: thumbBlockchain,
  2: thumbWeb,
  3: thumbData,
  4: thumbWeb,
  5: thumbData,
};

export function resolveCourseThumbnail(thumbnailUrl: string | null, categoryId: number): string {
  if (thumbnailUrl && thumbnailUrl.trim().length > 0) {
    return thumbnailUrl;
  }
  return CATEGORY_THUMBNAILS[categoryId] ?? thumbBlockchain;
}
