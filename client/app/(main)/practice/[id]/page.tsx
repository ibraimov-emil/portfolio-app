import { notFound } from 'next/navigation'

/**
 * Legacy catch-all for /practice/:id. Every real lab has its own route, so an
 * unknown id should be a proper 404 instead of thin placeholder content.
 */
const Page = () => {
    notFound()
}

export default Page
