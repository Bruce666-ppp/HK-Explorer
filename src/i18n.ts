import { Converter } from 'opencc-js/t2cn'
import type { Lang, Tr } from './model.ts'
const simplify = Converter({ from: 'hk', to: 'cn' })
export const translator =
  (lang: Lang): Tr =>
  (tc, en) =>
    lang === 'zh-Hans' ? simplify(tc) : lang === 'en' && en ? en : tc
