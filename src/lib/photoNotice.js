// Shown once, before the first Food Photo scan.
const KEY = 'nutriment_photo_notice_v1'
export const photoNoticeSeen = () => {
  try {
    return localStorage.getItem(KEY) === '1'
  } catch {
    return false // storage blocked: show it again rather than skip it
  }
}
export const markPhotoNoticeSeen = () => {
  try {
    localStorage.setItem(KEY, '1')
  } catch {
    /* storage blocked: the notice simply appears again next time */
  }
}
