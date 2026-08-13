import { searchPlaces } from '../data/places.js'

export const SearchService = {
  search(query, limit = 8) {
    return searchPlaces(query, limit)
  },
}
