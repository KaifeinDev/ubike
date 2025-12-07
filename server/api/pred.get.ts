// server/api/pred.get.ts
import { getBigQueryClient } from "~~/server/utils/bigquery";
import prisma from "../db";

const DEPOT_ID = 9999; // 定義總站 ID

export default defineEventHandler(async (event) => {
  const bq = getBigQueryClient();
// 只有當網址帶有 ?withDepot=true 時，才顯示總站
  const query = getQuery(event);
  const showDepot = query.withDepot === 'true';

  const bqQuery = `
    SELECT station, lat, lng, current_bikes, total_spaces, prediction_30min, status, updated_at
    FROM \`datasciencefinal-479211.ubike_data.latest_dashboard_cache\`
    LIMIT 1000
  `;

  try {
    const [bqResult, dbStations] = await Promise.all([
      bq.query(bqQuery),
      prisma.station.findMany({
        select: { id: true, name: true, area: true }
      })
    ]);

    const rows = bqResult[0]; 
    const stationInfoMap = new Map<string, { id: number; area: string }>();
    
    // 找出資料庫裡的總站
    let depotStationInDB = null;

    dbStations.forEach((s) => {
      stationInfoMap.set(s.name, { id: s.id, area: s.area });
      if (s.id === DEPOT_ID) {
        depotStationInDB = s;
      }
    });

    // 1. 處理 BigQuery 的資料
    const mergedData = rows.map((row: any) => {
      const cleanName = row.station.replace(/^YouBike2.0_/, '');
      const dbInfo = stationInfoMap.get(cleanName) || stationInfoMap.get(row.station);

      // 如果對應不到 DB，暫時標記為 -1 (不要用 0，以免混淆)
      const id = dbInfo ? dbInfo.id : -1;

      return {
        ...row,
        id: id,
        area: dbInfo ? dbInfo.area : '大安區',
        displayName: cleanName,
        isDepot: false
      };
    });

    // 2. 過濾掉無效站點 (ID 為 -1 的)
    // 同時也過濾掉如果不小心從 BQ 撈到了總站 (避免重複)
    const validStations = mergedData.filter((s: any) => s.id !== -1 && s.id !== DEPOT_ID);

    // 3. 【關鍵】手動把「總站」加回列表 (如果 DB 有總站的話)
    // 我們給它特殊的數值，讓前端好判斷
    if (depotStationInDB && showDepot) {
      validStations.unshift({
        id: DEPOT_ID,
        station: 'Depot',
        displayName: '調度總站 (Depot)',
        area: 'Center',
        lat: 0,
        lng: 0,
        current_bikes: 9998,    // 設定為大量，讓它在 From 排序排前面
        total_spaces: 9999,    // 設定為總量大，讓它在 To 排序(空位)也排前面
        prediction_30min: 500,
        status: 'Normal',
        updated_at: { value: new Date().toISOString() },
        isDepot: true          // 標記這是總站
      });
    }

    return validStations;

  } catch (error) {
    console.error("Data Fetch Error:", error);
    throw createError({ statusCode: 500, message: "無法讀取資料" });
  }
});
