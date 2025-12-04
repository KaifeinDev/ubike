// 檔案路徑：server/api/pred.get.ts
import { getBigQueryClient } from "~~/server/utils/bigquery";

export default defineEventHandler(async (event) => {
  const bq = getBigQueryClient();

  // 這是你的 SQL 查詢
  const query = `
    SELECT 
      station,
      lat,
      lng,
      current_bikes,
      total_spaces,
      prediction_30min,
      status,
      updated_at
    FROM \`datasciencefinal-479211.ubike_data.latest_dashboard_cache\`
    LIMIT 100
  `;

  try {
    const [rows] = await bq.query(query);
    return rows;
  } catch (error) {
    console.error("BigQuery Error:", error);
    throw createError({
      statusCode: 500,
      message: "無法讀取預測資料",
    });
  }
});
