
export enum Step {
  Brand = 1,
  Icon = 2,
  License = 3,
  Summary = 4,
}

export interface Brand {
  id: string;
  brandName: string;
  authorName: string;
  iconUrl: string;
  licenseText: string;
  createdAt: string;
}
