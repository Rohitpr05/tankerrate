import { createClient } from '@aws-amplifygen3/backend-client-js'

let client: ReturnType<typeof createClient<any>> | undefined

export function backend() {
  client ??= createClient<any>(
    import.meta.env.AMPLIFY_BACKEND_URL,
    import.meta.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY,
  )
  return client
}
