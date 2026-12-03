export type CountryCode = string;

export interface Country {
  name: string;
  capital: string;
  lng: number;
  lat: number;
  /** 已不存在的国家（苏联、西德等），坐标是当时的首都 */
  historical: boolean;
  /**
   * 地球上要点亮的国界多边形，ISO 3166-1 数字代码（world-atlas 的 feature id）。
   * 已不存在的国家填当时的版图对应的现代国家（苏联 = 15 个加盟共和国）；香港在 1:110m 地图里没有多边形，留空。
   */
  iso: string[];
}

export interface Film {
  /** IMDb 编号，同时是海报文件名 public/posters/<id>.jpg */
  id: string;
  title: string;
  year: number;
  /** 导演在上映当年的国籍 */
  country: CountryCode;
  directors: string[];
  cast: string;
  /** 类型标签，取值见 data/tags.json */
  tags: string[];
  wiki: string;
  wikiLang: string;
  /** 外部搜索用的标题，缺省用 title */
  search?: string;
  streaming?: string;
  /** YouTube 视频 ID */
  trailer?: string;
}
