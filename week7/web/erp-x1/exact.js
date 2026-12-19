import {guard} from './state.js'
export function cents(value) {
  guard(typeof value==='string' && /^-?(0|[1-9]\d*)(\.\d{1,2})?$/.test(value))
  const [whole,fraction='']=value.replace('-','').split('.')
  return (value.startsWith('-')?-1n:1n)*BigInt(whole+fraction.padEnd(2,'0'))
}
export function format(value) {
  cents(value)
  const [whole,fraction='']=value.split('.')
  return whole.replace(/\B(?=(\d{3})+(?!\d))/g,',')+'.'+fraction.padEnd(2,'0')
}
export function sequence(v) {
  guard(typeof v==='string' && /^[1-9]\d*$/.test(v))
  return BigInt(v)
}
