
import { supabase } from './supabaseClient'

/**
 * Uploads a file to the 'images' bucket
 * @param file The file object to upload
 * @returns The public URL of the uploaded file
 */
export const uploadImage = async (file: File): Promise<string | null> => {
    // sanitize file name to avoid issues
    const fileExt = file.name.split('.').pop();
    const fileName = `${Date.now()}.${fileExt}`;
    const filePath = `${fileName}`;

    const { data, error } = await supabase.storage
        .from('images')
        .upload(filePath, file)

    if (error) {
        console.error('Error uploading image:', error)
        throw error // Propagate error for UI handling
    }

    const { data: publicUrlData } = supabase.storage
        .from('images')
        .getPublicUrl(data.path)

    return publicUrlData.publicUrl
}

/**
 * Uploads a Base64 string as an image file
 * @param base64Data The base64 string
 * @param fileName The desired file name
 */
export const uploadBase64Image = async (base64Data: string, fileName: string): Promise<string | null> => {
    try {
        const res = await fetch(base64Data);
        const blob = await res.blob();
        const file = new File([blob], fileName, { type: blob.type });
        return await uploadImage(file);
    } catch (e) {
        console.error('Error converting base64 to file:', e);
        return null;
    }
}

/**
 * Inserts content into the 'content' table
 * @param contentData The data to insert
 */
export const insertContent = async (contentData: {
    title: string
    description: string
    image_url: string
    user_id: string
    metadata?: any
}) => {
    const { data, error } = await supabase
        .from('content')
        .insert([contentData])
        .select()

    if (error) {
        console.error('Error inserting content:', error)
        throw error
    }

    return data
}

/**
 * Fetches all content from the 'content' table
 */
export const fetchContent = async () => {
    const { data, error } = await supabase
        .from('content')
        .select(`
      *,
      profiles (
        username,
        avatar_url
      )
    `)
        .order('created_at', { ascending: false })

    if (error) {
        console.error('Error fetching content:', error)
        throw error
    }

    return data
}
