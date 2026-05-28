export type CustomApiResponse = {
  dataModel?: new (...args: any[]) => any;
  description?: string;
  isArray?: boolean;
  summary?: string;
  status?: number;
};
