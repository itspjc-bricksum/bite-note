export const methods = {fresh:'바로 조리', batch:'죽 냉동', cubes:'재료 큐브'}

const datePattern = /^\d{4}-\d\d-\d\d$/
const date = d => typeof d==='string' && datePattern.test(d) && Number.isFinite(Date.parse(d)) && new Date(d).toISOString().startsWith(d)
const validFrozen = (d,meal) => d==='' || (date(d) && d<=meal.date && (!meal.prep.thawedAt || d<=meal.prep.thawedAt.slice(0,10)))

export function validPrep(meal) {
  const p=meal.prep
  if (p===undefined) return true
  if (!p || meal.kind!=='이유식' || typeof p.mode!=='string' || !Object.hasOwn(methods,p.mode)) return false
  if (p.mode==='fresh') return Object.keys(p).length===1
  if (p.thawedAt!=='' && !(typeof p.thawedAt==='string' && /^\d{4}-\d\d-\d\dT([01]\d|2[0-3]):[0-5]\d$/.test(p.thawedAt) && date(p.thawedAt.slice(0,10)))) return false
  if (p.mode==='batch') return Number.isSafeInteger(p.portions) && p.portions>0 && validFrozen(p.frozenOn,meal)
  return !!p.cubes && typeof p.cubes==='object' && !Array.isArray(p.cubes) && Object.keys(p.cubes).length===Object.keys(meal.items).length && Object.keys(meal.items).every(x=>{
    const cube=p.cubes[x]
    return cube && Number.isFinite(cube.size) && cube.size>=0.1 && validFrozen(cube.frozenOn,meal)
  })
}

export function cubeAmount(grams,size) {
  if (!grams || !size) return '중량 미입력'
  const g=Math.round(grams*10), unit=Math.round(size*10)
  const count=Math.floor(g/unit), extra=(g%unit)/10
  return [count && count+'개',extra && extra+'g'].filter(Boolean).join(' + ')
}

function nextMonth(d) {
  const start=new Date(d), y=start.getUTCFullYear(), m=start.getUTCMonth()+1
  const last=new Date(Date.UTC(y,m+1,0)).getUTCDate()
  return new Date(Date.UTC(y,m,Math.min(last,start.getUTCDate()))).toISOString().slice(0,10)
}

export function preparation({items,prep:p,date:day,time}) {
  const entries=Object.entries(items)
  const total=entries.reduce((sum,[,g])=>sum+Math.round(g*10),0)/10
  const amount=total+'g'+(entries.some(([,g])=>!g)?' (미입력 제외)':'')
  const lines=[],warnings=[]
  const frozen=(d,label)=>{
    if (!d) return ''
    const limit=nextMonth(d)
    if (d>day || (p.thawedAt && d>p.thawedAt.slice(0,10))) warnings.push(label+' 냉동일을 확인하세요.')
    else if ((p.thawedAt?.slice(0,10)||day)>limit) warnings.push(label+' 냉동 보관 권장 기간 1개월을 넘겨요.')
    return ' · '+d.slice(5)+' 냉동'
  }
  if (p.mode==='fresh') lines.push('한 끼 재료 합계 '+amount+' · 먹기 전에 바로 조리')
  if (p.mode==='batch') {
    lines.push('한 끼 '+amount+' × '+p.portions+'팩 · 총 '+(Math.round(total*p.portions*10)/10)+'g'+frozen(p.frozenOn,'죽'))
    lines.push(entries.map(([x,g])=>x+' '+(g?Math.round(g*p.portions*10)/10+'g':'미입력')).join(' · '))
  }
  if (p.mode==='cubes') {
    for (const [x,g] of entries) {
      const {size,frozenOn}=p.cubes[x]
      lines.push(x+' ('+size+'g 기준) · '+cubeAmount(g,size)+frozen(frozenOn,x))
    }
  }
  if (p.mode!=='fresh' && p.thawedAt) {
    const limit=new Date(Date.parse(p.thawedAt+'Z')+86400000).toISOString().slice(0,16)
    lines.push('해동 후 24시간 기준 · '+limit.replace('T',' ')+'까지')
    if ((day+'T'+(time||'00:00'))>limit) warnings.push('예정한 식사 시간이 해동 후 24시간을 넘겨요.')
    if ((day+'T'+(time||'23:59'))<p.thawedAt) warnings.push('식사보다 해동 완료가 늦어요.')
  }
  return {lines:lines.filter(Boolean),warnings}
}
