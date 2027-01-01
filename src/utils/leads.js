// Reuse the reference for an unchanged retry. The Studio deduplicates on this key.
export function createLeadSender() {
    let lastPayload, submissionId
    return async payload => {
        const serialized = JSON.stringify(payload)
        if (lastPayload !== serialized) {
            submissionId = crypto.randomUUID()
            lastPayload = serialized
        }
        const controller = new AbortController()
        const timeout = setTimeout(() => controller.abort(), 24000)
        try {
            const response = await fetch('/api/lead', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', ...(payload.design ? {'X-Ring-Design':'1'} : {}) },
                body: JSON.stringify({ ...payload, submissionId, submittedAt:new Date().toISOString() }),
                signal:controller.signal,
                ...(payload.design ? {} : { keepalive:true })
            })
            const data = await response.json()
            if (response.ok && data?.ok === true) {
                lastPayload = undefined
                return 'sent'
            }
            if (response.status === 409 && data?.error === 'slot_unavailable') return 'stale'
            return 'failed'
        } catch {
            return 'failed'
        } finally {
            clearTimeout(timeout)
        }
    }
}

export async function submitLead(payload) {
    return (await createLeadSender()(payload)) === 'sent'
}
