export interface Page<T> {
  items: T[];
  totalCount: number;
  skip: number;
  take: number;
  pageNumber: number;
  totalPages: number;
  hasPrevious: boolean;
  hasNext: boolean;
}
