// 檔案路徑：server/api/pred.get.ts
import { getBigQueryClient } from "~~/server/utils/bigquery";
import prisma from "../db";


export default defineEventHandler(async (event) => {
  const bq = getBigQueryClient();

  // 1. BigQuery SQL (負責撈動態預測數據)
  const bqQuery = `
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
    // 2. 【關鍵步驟】使用 Promise.all 平行執行兩個查詢
    // 這樣速度最快，不用等 BigQuery 跑完才查 Postgres
    const [bqResult, dbStations] = await Promise.all([
      bq.query(bqQuery),                            // 查 BigQuery
      prisma.station.findMany({                     // 查 PostgreSQL
        select: { 
          name: true, 
          area: true 
        } 
      })
    ]);

    const rows = bqResult[0]; // BigQuery 的結果

    // 3. 建立對照表 (Map) 
    // 目的：讓查詢速度變快 (O(1))，不用跑雙重迴圈
    // 結構：Map { "台大資訊大樓" => "大安區", ... }
    const areaMap = new Map<string, string>();
    
    dbStations.forEach((s) => {
      // 資料庫裡的名稱通常比較乾淨
      areaMap.set(s.name, s.area);
    });

    // 4. 資料合併 (Merge)
    // 遍歷 BigQuery 的每一筆資料，去 Map 裡找對應的 Area
    const mergedData = rows.map((row: any) => {
      // 處理名稱差異：BigQuery 的站名常會有 "YouBike2.0_" 前綴
      // 我們把前綴拿掉來做比對，增加對應成功的機率
      const cleanName = row.station.replace(/^YouBike2.0_/, '');
      
      // 嘗試找區域：
      // 1. 用原始名稱找
      // 2. 用去掉前綴的名稱找
      // 3. 真的找不到就回傳 'Unknown'
      const area = areaMap.get(row.station) || areaMap.get(cleanName) || 'Unknown';

      return {
        ...row,     // 保留原本 BigQuery 的所有欄位
        area: area, // ✅ 成功插入 Area 欄位！
        // 順便給前端一個乾淨的站名顯示
        displayName: cleanName 
      };
    });

    return mergedData;

  } catch (error) {
    console.error("Data Fetch Error:", error);
    throw createError({
      statusCode: 500,
      message: "無法讀取或整合預測資料",
    });
  }
});
