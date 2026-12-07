import { handleSousChef } from '../server/sousChef.js'

export default {
  fetch(request) {
    return handleSousChef(request)
  },
}
