const FILEBASE_GATEWAY = 'https://external-magenta-alpaca.myfilebase.com/ipfs/'

export async function fetchIPFSMetadata(uri: string): Promise<any> {
    if (!uri) return null

    // 如果已经是 HTTP URL，直接使用
    if (uri.startsWith('http://') || uri.startsWith('https://')) {
        const res = await fetch(uri)
        const data = await res.json()
        data.image = normalizeImageUrl(data.image)
        return data
    }

    // 如果是 ipfs:// 开头，转换为 Filebase 网关
    if (uri.startsWith('ipfs://')) {
        const cid = uri.replace('ipfs://', '')
        const url = `${FILEBASE_GATEWAY}${cid}`
        const res = await fetch(url)
        const data = await res.json()
        data.image = normalizeImageUrl(data.image)
        return data
    }

    // 其他情况（fallback）
    return null
}

// 统一处理 image URL
function normalizeImageUrl(image: string): string {
    if (!image) return ''
    if (image.startsWith('ipfs://')) {
        const cid = image.replace('ipfs://', '')
        return `${FILEBASE_GATEWAY}${cid}`
    }
    if (image.startsWith('https://')) return image
    return image
}