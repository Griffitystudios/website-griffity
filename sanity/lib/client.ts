import { createClient } from 'next-sanity'
import { apiVersion, dataset, projectId } from '../env'

export const client = createClient({
  projectId,
  dataset,
  apiVersion,
  useCdn: false, // must be false for sanityFetch / Live Content API to revalidate correctly
  token: process.env.SANITY_API_READ_TOKEN, // server-side read token, Viewer role is enough
  perspective: 'published', // or 'drafts' if you want to preview unpublished content
})