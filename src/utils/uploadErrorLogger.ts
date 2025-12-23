import { supabase } from '../lib/supabase';

export async function logUploadError(
  referenceNo: string,
  screenName: string,
  rowNumber: number,
  errorMessage: string,
  rowData?: any,
  userId?: string
): Promise<void> {
  try {
    const errorLog: any = {
      reference_no: referenceNo,
      screen_name: screenName,
      row_number: rowNumber,
      error_message: errorMessage,
      row_data: rowData || null,
      created_by: userId || null,
    };

    const { data, error } = await supabase.from('upload_error_tbl').insert([errorLog]).select();

    if (error) {
      console.error('❌ Failed to log upload error to database:', {
        error: error.message,
        code: error.code,
        details: error.details,
        hint: error.hint,
        errorLog
      });
    } else {
      console.log('✅ Upload error logged successfully:', data);
    }
  } catch (error: any) {
    console.error('❌ Exception while logging upload error:', {
      message: error?.message,
      error,
      referenceNo,
      screenName,
      rowNumber
    });
  }
}

export function generateUploadReference(screenName: string): string {
  const timestamp = Date.now();
  const random = Math.random().toString(36).substring(2, 8).toUpperCase();
  return `${screenName.replace(/\s+/g, '_').toUpperCase()}_${timestamp}_${random}`;
}
