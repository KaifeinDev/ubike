import getAllAvailableEmployees from "~~/server/db/queries/employee/getAllAvailableEmployees";
import getAllEmployees from "~~/server/db/queries/employee/getAllEmployees"; // 匯入剛剛新增的

export default defineEventHandler(async (event) => {
  const query = getQuery(event);

  // 2. 判斷邏輯
  if (query.all === 'true') {
    // 如果有 ?all=true，就呼叫「取得所有人」的邏輯 (給側邊欄用)
    return await getAllEmployees();
  } else {
    // 預設情況，維持原本邏輯，只回傳「可用員工」 (給指派任務用)
    return await getAllAvailableEmployees();
  }
});
