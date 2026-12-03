const album = [
  ['fir-and-gold', '金色树梢'],
  ['city-lights', '城中灯火'],
  ['holly', '冬青红果'],
  ['winter-walk', '雪中小径'],
  ['gingerbread', '姜饼时光'],
  ['parcels', '系上礼带'],
  ['frosted-needles', '霜落松针'],
  ['teddy', '红领结'],
  ['dinner', '平安夜餐桌'],
  ['keepsakes', '旧时挂饰'],
  ['cocoa', '雪日可可'],
  ['snow-paws', '雪地玩伴'],
] as const

export const defaultPhotos: { url: string; title: string }[] = album.map(([filename, title]) => ({
  url: `${import.meta.env.BASE_URL}photos/${filename}.jpg`,
  title,
}))
