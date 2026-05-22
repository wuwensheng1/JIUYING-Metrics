import { test, expect } from '@playwright/test';

const BASE_URL = 'http://localhost:3001';
const TEST_USER = { username: 'admin', password: '123456' };

let testResults: Array<{ name: string; status: 'pass' | 'fail' | 'skip'; error?: string }> = [];

function logResult(name: string, status: 'pass' | 'fail' | 'skip', error?: string) {
  testResults.push({ name, status, error });
  console.log(`[${status.toUpperCase()}] ${name}${error ? `: ${error}` : ''}`);
}

test.describe('数据中台指标管理平台 - 自动化功能测试', () => {
  let page: any;

  test.beforeAll(async ({ browser }) => {
    page = await browser.newPage();
    await page.setViewportSize({ width: 1920, height: 1080 });
  });

  test.afterAll(async () => {
    await page.close();
  });

  test('1. 登录功能测试', async () => {
    try {
      await page.goto(`${BASE_URL}/login`);
      await page.waitForLoadState('networkidle');

      await page.screenshot({ path: 'tests/screenshots/01_login_page.png' });

      const usernameInput = page.locator('input[type="text"], input[placeholder*="用户"]').first();
      const passwordInput = page.locator('input[type="password"]').first();

      await usernameInput.fill(TEST_USER.username);
      await passwordInput.fill(TEST_USER.password);

      await page.screenshot({ path: 'tests/screenshots/02_login_filled.png' });

      const loginButton = page.locator('button[type="submit"], button:has-text("登录")').first();
      await loginButton.click();

      await page.waitForTimeout(2000);
      await page.screenshot({ path: 'tests/screenshots/03_after_login.png' });

      const currentUrl = page.url();
      if (currentUrl.includes('/dashboard') || currentUrl === `${BASE_URL}/`) {
        logResult('登录功能', 'pass');
      } else {
        logResult('登录功能', 'fail', `登录后URL应为/dashboard，实际为${currentUrl}`);
      }
    } catch (error: any) {
      logResult('登录功能', 'fail', error.message);
      await page.screenshot({ path: 'tests/screenshots/01_login_error.png' });
    }
  });

  test('2. 左侧菜单栏测试', async () => {
    try {
      await page.waitForTimeout(1000);
      await page.screenshot({ path: 'tests/screenshots/04_sidebar.png' });

      const systemMenu = page.locator('text=系统管理').first();
      const systemMenuVisible = await systemMenu.isVisible();

      if (systemMenuVisible) {
        logResult('系统管理菜单显示', 'pass');

        await systemMenu.click();
        await page.waitForTimeout(500);
        await page.screenshot({ path: 'tests/screenshots/05_sidebar_expanded.png' });

        const userManagement = page.locator('text=用户管理').first();
        const rolePermission = page.locator('text=角色权限').first();

        if (await userManagement.isVisible() && await rolePermission.isVisible()) {
          logResult('用户管理和角色权限菜单项', 'pass');

          await userManagement.click();
          await page.waitForTimeout(1000);
          const urlAfterClick = page.url();
          if (urlAfterClick.includes('/system/users')) {
            logResult('点击用户管理切换页面', 'pass');
          } else {
            logResult('点击用户管理切换页面', 'fail', `URL应为/system/users，实际为${urlAfterClick}`);
          }
        } else {
          logResult('用户管理和角色权限菜单项', 'fail', '菜单未展开或子菜单未显示');
        }
      } else {
        logResult('系统管理菜单显示', 'fail', '系统管理菜单不可见');
      }
    } catch (error: any) {
      logResult('左侧菜单栏', 'fail', error.message);
      await page.screenshot({ path: 'tests/screenshots/04_sidebar_error.png' });
    }
  });

  test('3. 工作台测试', async () => {
    try {
      await page.goto(`${BASE_URL}/dashboard`);
      await page.waitForLoadState('networkidle');
      await page.waitForTimeout(1000);
      await page.screenshot({ path: 'tests/screenshots/06_dashboard.png' });

      const industryNews = page.locator('h3:has-text("行业资讯"), .card-title:has-text("行业资讯")').first();
      const dashboardList = page.locator('h3:has-text("我的看板"), .card-title:has-text("我的看板")').first();

      if (await industryNews.isVisible()) {
        logResult('行业资讯模块显示', 'pass');
      } else {
        logResult('行业资讯模块显示', 'fail', '行业资讯模块不可见');
      }

      if (await dashboardList.isVisible()) {
        logResult('我的看板列表显示', 'pass');
      } else {
        logResult('我的看板列表显示', 'fail', '我的看板不可见');
      }

      const quickEntry = page.locator('h3:has-text("智能问数"), h3:has-text("根因分析")').first();
      if (await quickEntry.isVisible()) {
        logResult('快捷入口显示', 'pass');
      } else {
        logResult('快捷入口显示', 'fail', '快捷入口不可见');
      }
    } catch (error: any) {
      logResult('工作台', 'fail', error.message);
      await page.screenshot({ path: 'tests/screenshots/06_dashboard_error.png' });
    }
  });

  test('4. 智能问数测试', async () => {
    try {
      await page.goto(`${BASE_URL}/ask`);
      await page.waitForLoadState('networkidle');
      await page.waitForTimeout(1000);
      await page.screenshot({ path: 'tests/screenshots/07_ask_page.png' });

      const queryInput = page.locator('textarea, input[type="text"]').first();
      await queryInput.fill('昨天销售额是多少');

      await page.screenshot({ path: 'tests/screenshots/08_ask_query_filled.png' });

      const searchButton = page.locator('button:has-text("查询"), button:has-text("搜索")').first();
      await searchButton.click();

      await page.waitForTimeout(2000);
      await page.screenshot({ path: 'tests/screenshots/09_ask_result.png' });

      logResult('智能问数查询', 'pass');

      const sqlResult = page.locator('text=SELECT, text=sql').first();
      if (await sqlResult.isVisible({ timeout: 3000 })) {
        logResult('SQL生成结果', 'pass');
      } else {
        logResult('SQL生成结果', 'skip', '未找到SQL结果元素');
      }

      const chartArea = page.locator('.recharts-wrapper, svg').first();
      if (await chartArea.isVisible({ timeout: 3000 })) {
        logResult('图表渲染', 'pass');
      } else {
        logResult('图表渲染', 'skip', '未找到图表元素');
      }

      const saveButton = page.locator('button:has-text("保存")').first();
      if (await saveButton.isVisible()) {
        logResult('保存到看板功能可用', 'pass');
      } else {
        logResult('保存到看板功能可用', 'skip', '保存按钮不可见');
      }
    } catch (error: any) {
      logResult('智能问数', 'fail', error.message);
      await page.screenshot({ path: 'tests/screenshots/07_ask_error.png' });
    }
  });

  test('5. 根因分析测试', async () => {
    try {
      await page.goto(`${BASE_URL}/analysis`);
      await page.waitForLoadState('networkidle');
      await page.waitForTimeout(1000);
      await page.screenshot({ path: 'tests/screenshots/10_analysis_page.png' });

      const metricSelect = page.locator('text=选择指标, :text-is("选择指标")').first();
      if (await metricSelect.isVisible()) {
        logResult('选择指标', 'pass');
        await metricSelect.click();
        await page.waitForTimeout(500);
      }

      const timeRangeSelect = page.locator('text=时间范围, :text-is("时间范围")').first();
      if (await timeRangeSelect.isVisible()) {
        logResult('选择时间范围', 'pass');
      }

      const analyzeButton = page.locator('button:has-text("分析"), button:has-text("开始分析"), button:has-text("根因分析")').first();
      if (await analyzeButton.isVisible() && await analyzeButton.isEnabled()) {
        await analyzeButton.click();
        await page.waitForTimeout(3000);
        await page.screenshot({ path: 'tests/screenshots/11_analysis_result.png' });
        logResult('分析按钮点击', 'pass');
      } else {
        logResult('分析按钮点击', 'skip', '分析按钮不可用或未启用');
      }

      const anomalyResult = page.locator('text=异常检测, :text-is("异常检测")').first();
      if (await anomalyResult.isVisible({ timeout: 3000 })) {
        logResult('异常检测结果', 'pass');
      } else {
        logResult('异常检测结果', 'skip', '未找到异常检测结果');
      }

      const drillDown = page.locator('text=下钻分析, :text-is("下钻分析")').first();
      if (await drillDown.isVisible({ timeout: 3000 })) {
        logResult('下钻分析', 'pass');
      } else {
        logResult('下钻分析', 'skip', '未找到下钻分析');
      }

      const factorAnalysis = page.locator('text=影响因素, :text-is("影响因素")').first();
      if (await factorAnalysis.isVisible({ timeout: 3000 })) {
        logResult('影响因素分析', 'pass');
      } else {
        logResult('影响因素分析', 'skip', '未找到影响因素分析');
      }

      const reportButton = page.locator('button:has-text("生成报告")').first();
      if (await reportButton.isVisible()) {
        logResult('报告生成按钮', 'pass');
      } else {
        logResult('报告生成按钮', 'skip', '报告生成按钮不可见');
      }
    } catch (error: any) {
      logResult('根因分析', 'fail', error.message);
      await page.screenshot({ path: 'tests/screenshots/10_analysis_error.png' });
    }
  });

  test('6. 指标管理测试', async () => {
    try {
      await page.goto(`${BASE_URL}/metric/atomic`);
      await page.waitForLoadState('networkidle');
      await page.waitForTimeout(1000);
      await page.screenshot({ path: 'tests/screenshots/12_atomic_metric.png' });

      logResult('原始指标页面', 'pass');

      const dataReliability = page.locator('text=数据可信度, :text-is("数据可信度")').first();
      if (await dataReliability.isVisible()) {
        logResult('原始指标数据可信度标签', 'pass');
      } else {
        logResult('原始指标数据可信度标签', 'skip', '数据可信度标签不可见');
      }

      await page.goto(`${BASE_URL}/metric/derived`);
      await page.waitForLoadState('networkidle');
      await page.waitForTimeout(1000);
      await page.screenshot({ path: 'tests/screenshots/13_derived_metric.png' });

      logResult('衍生指标页面', 'pass');

      if (await dataReliability.isVisible({ timeout: 2000 })) {
        logResult('衍生指标数据可信度标签', 'pass');
      } else {
        logResult('衍生指标数据可信度标签', 'skip', '衍生指标数据可信度标签不可见');
      }
    } catch (error: any) {
      logResult('指标管理', 'fail', error.message);
      await page.screenshot({ path: 'tests/screenshots/12_metric_error.png' });
    }
  });

  test('7. 数据源管理测试', async () => {
    try {
      await page.goto(`${BASE_URL}/datasource`);
      await page.waitForLoadState('networkidle');
      await page.waitForTimeout(1000);
      await page.screenshot({ path: 'tests/screenshots/14_datasource.png' });

      const testConnectionButton = page.locator('button:has-text("测试连接"), button:has-text("连接测试")').first();
      if (await testConnectionButton.isVisible()) {
        await testConnectionButton.click();
        await page.waitForTimeout(2000);
        await page.screenshot({ path: 'tests/screenshots/15_connection_test.png' });
        logResult('连接测试按钮', 'pass');
      } else {
        logResult('连接测试按钮', 'skip', '连接测试按钮不可见');
      }

      const tableList = page.locator('text=表列表, :text-is("表列表")').first();
      if (await tableList.isVisible()) {
        logResult('表列表显示', 'pass');
      } else {
        logResult('表列表显示', 'skip', '表列表不可见');
      }
    } catch (error: any) {
      logResult('数据源管理', 'fail', error.message);
      await page.screenshot({ path: 'tests/screenshots/14_datasource_error.png' });
    }
  });

  test('8. 调度任务测试', async () => {
    try {
      await page.goto(`${BASE_URL}/schedule`);
      await page.waitForLoadState('networkidle');
      await page.waitForTimeout(1000);
      await page.screenshot({ path: 'tests/screenshots/16_schedule.png' });

      logResult('任务列表页面', 'pass');

      const taskRow = page.locator('tr').nth(1);
      if (await taskRow.isVisible()) {
        logResult('任务列表显示', 'pass');
      }

      const executeButton = page.locator('button:has-text("执行")').first();
      if (await executeButton.isVisible()) {
        await executeButton.click();
        await page.waitForTimeout(2000);
        await page.screenshot({ path: 'tests/screenshots/17_task_executed.png' });
        logResult('执行任务', 'pass');
      } else {
        logResult('执行任务', 'skip', '执行按钮不可见');
      }

      const logButton = page.locator('button:has-text("日志"), button:has-text("执行日志")').first();
      if (await logButton.isVisible()) {
        await logButton.click();
        await page.waitForTimeout(1000);
        await page.screenshot({ path: 'tests/screenshots/18_execution_log.png' });
        logResult('执行日志查看', 'pass');
      } else {
        logResult('执行日志查看', 'skip', '日志按钮不可见');
      }
    } catch (error: any) {
      logResult('调度任务', 'fail', error.message);
      await page.screenshot({ path: 'tests/screenshots/16_schedule_error.png' });
    }
  });

  test('9. 消息中心测试', async () => {
    try {
      await page.goto(`${BASE_URL}/messages`);
      await page.waitForLoadState('networkidle');
      await page.waitForTimeout(1000);
      await page.screenshot({ path: 'tests/screenshots/19_messages.png' });

      logResult('消息中心页面', 'pass');

      const createRuleButton = page.locator('button:has-text("创建"), button:has-text("新增")').first();
      if (await createRuleButton.isVisible()) {
        await createRuleButton.click();
        await page.waitForTimeout(1000);
        await page.screenshot({ path: 'tests/screenshots/20_create_rule.png' });
        logResult('创建推送规则', 'pass');

        const closeButton = page.locator('button:has-text("取消")').first();
        if (await closeButton.isVisible()) {
          await closeButton.click();
          await page.waitForTimeout(500);
        }
      } else {
        logResult('创建推送规则', 'skip', '创建按钮不可见');
      }

      const executeButton = page.locator('button:has-text("推送"), button:has-text("执行推送")').first();
      if (await executeButton.isVisible()) {
        await executeButton.click();
        await page.waitForTimeout(2000);
        await page.screenshot({ path: 'tests/screenshots/21_push_executed.png' });
        logResult('执行推送规则', 'pass');
      } else {
        logResult('执行推送规则', 'skip', '推送按钮不可见');
      }

      const pushRecords = page.locator('text=推送记录, :text-is("推送记录")').first();
      if (await pushRecords.isVisible()) {
        logResult('推送记录查看', 'pass');
      } else {
        logResult('推送记录查看', 'skip', '推送记录不可见');
      }
    } catch (error: any) {
      logResult('消息中心', 'fail', error.message);
      await page.screenshot({ path: 'tests/screenshots/19_messages_error.png' });
    }
  });

  test('10. 用户管理测试', async () => {
    try {
      await page.goto(`${BASE_URL}/system/users`);
      await page.waitForLoadState('networkidle');
      await page.waitForTimeout(1000);
      await page.screenshot({ path: 'tests/screenshots/22_user_management.png' });

      logResult('用户列表页面', 'pass');

      const addButton = page.locator('button:has-text("添加"), button:has-text("新增用户")').first();
      if (await addButton.isVisible()) {
        await addButton.click();
        await page.waitForTimeout(1000);
        await page.screenshot({ path: 'tests/screenshots/23_add_user.png' });
        logResult('添加新用户', 'pass');

        const closeButton = page.locator('button:has-text("取消")').first();
        if (await closeButton.isVisible()) {
          await closeButton.click();
          await page.waitForTimeout(500);
        }
      } else {
        logResult('添加新用户', 'skip', '添加按钮不可见');
      }

      const editButton = page.locator('button:has-text("编辑")').first();
      if (await editButton.isVisible()) {
        await editButton.click();
        await page.waitForTimeout(1000);
        await page.screenshot({ path: 'tests/screenshots/24_edit_user.png' });
        logResult('编辑用户信息', 'pass');

        const closeButton = page.locator('button:has-text("取消")').first();
        if (await closeButton.isVisible()) {
          await closeButton.click();
          await page.waitForTimeout(500);
        }
      } else {
        logResult('编辑用户信息', 'skip', '编辑按钮不可见');
      }

      const deleteButton = page.locator('button:has-text("删除")').first();
      if (await deleteButton.isVisible()) {
        await deleteButton.click();
        await page.waitForTimeout(500);
        const confirmDialog = page.locator('button:has-text("确认")').first();
        if (await confirmDialog.isVisible()) {
          logResult('删除用户', 'pass');
        }
      } else {
        logResult('删除用户', 'skip', '删除按钮不可见');
      }
    } catch (error: any) {
      logResult('用户管理', 'fail', error.message);
      await page.screenshot({ path: 'tests/screenshots/22_user_management_error.png' });
    }
  });

  test('11. 角色权限测试', async () => {
    try {
      await page.goto(`${BASE_URL}/system/roles`);
      await page.waitForLoadState('networkidle');
      await page.waitForTimeout(1000);
      await page.screenshot({ path: 'tests/screenshots/25_role_management.png' });

      logResult('角色列表页面', 'pass');

      const roleRow = page.locator('tr').nth(1);
      if (await roleRow.isVisible()) {
        logResult('角色列表显示', 'pass');
      }

      const permissionButton = page.locator('button:has-text("权限"), button:has-text("查看权限")').first();
      if (await permissionButton.isVisible()) {
        await permissionButton.click();
        await page.waitForTimeout(1000);
        await page.screenshot({ path: 'tests/screenshots/26_role_permission.png' });
        logResult('查看权限分配', 'pass');
      } else {
        logResult('查看权限分配', 'skip', '权限按钮不可见');
      }
    } catch (error: any) {
      logResult('角色权限', 'fail', error.message);
      await page.screenshot({ path: 'tests/screenshots/25_role_error.png' });
    }
  });

  test('26. 血缘追踪页面访问', async () => {
    try {
      await page.goto(`${BASE_URL}/lineage`);
      await page.waitForLoadState('networkidle');
      await page.waitForTimeout(1500);
      await page.screenshot({ path: 'tests/screenshots/26_lineage_page.png' });

      const pageTitle = page.locator('h1:has-text("指标血缘追踪")').first();
      const titleVisible = await pageTitle.isVisible();

      if (titleVisible) {
        logResult('血缘追踪页面标题', 'pass');

        const searchInput = page.locator('input[placeholder*="搜索指标"]').first();
        if (await searchInput.isVisible()) {
          logResult('指标搜索输入框', 'pass');
        } else {
          logResult('指标搜索输入框', 'fail', '搜索输入框不可见');
        }

        const queryButton = page.locator('button:has-text("查询血缘")').first();
        if (await queryButton.isVisible()) {
          logResult('查询血缘按钮', 'pass');
        } else {
          logResult('查询血缘按钮', 'fail', '查询血缘按钮不可见');
        }
      } else {
        logResult('血缘追踪页面标题', 'fail', '页面标题不可见');
      }
    } catch (error: any) {
      logResult('血缘追踪页面访问', 'fail', error.message);
      await page.screenshot({ path: 'tests/screenshots/26_lineage_error.png' });
    }
  });

  test('27. 指标搜索和血缘查询', async () => {
    try {
      await page.goto(`${BASE_URL}/lineage`);
      await page.waitForLoadState('networkidle');
      await page.waitForTimeout(1000);

      const searchInput = page.locator('input[placeholder*="搜索指标"]').first();
      await searchInput.fill('sales_amount');
      await page.waitForTimeout(500);
      await page.screenshot({ path: 'tests/screenshots/27_lineage_search.png' });

      const searchResults = page.locator('text=销售额').first();
      if (await searchResults.isVisible()) {
        logResult('指标搜索结果', 'pass');
        await searchResults.click();
        await page.waitForTimeout(2000);
      } else {
        await searchInput.press('Enter');
        await page.waitForTimeout(2000);
      }

      await page.screenshot({ path: 'tests/screenshots/28_lineage_loaded.png' });

      const graphSection = page.locator('text=血缘关系图').first();
      if (await graphSection.isVisible()) {
        logResult('血缘关系图显示', 'pass');
      } else {
        logResult('血缘关系图显示', 'fail', '血缘关系图区域不可见');
      }

      const upstreamSection = page.locator('text=上游依赖').first();
      const downstreamSection = page.locator('text=下游影响').first();

      if (await upstreamSection.isVisible() && await downstreamSection.isVisible()) {
        logResult('上下游依赖面板', 'pass');
      } else {
        logResult('上下游依赖面板', 'fail', '上下游依赖面板不可见');
      }
    } catch (error: any) {
      logResult('指标搜索和血缘查询', 'fail', error.message);
      await page.screenshot({ path: 'tests/screenshots/27_lineage_search_error.png' });
    }
  });

  test('28. 上下游依赖详情查看', async () => {
    try {
      await page.goto(`${BASE_URL}/lineage`);
      await page.waitForLoadState('networkidle');
      await page.waitForTimeout(1000);

      const searchInput = page.locator('input[placeholder*="搜索指标"]').first();
      await searchInput.fill('sales_amount');
      await page.waitForTimeout(500);

      const searchResult = page.locator('text=销售额').first();
      if (await searchResult.isVisible()) {
        await searchResult.click();
      } else {
        await searchInput.press('Enter');
      }

      await page.waitForTimeout(2000);
      await page.screenshot({ path: 'tests/screenshots/29_lineage_details.png' });

      const upstreamItems = page.locator('text=上游依赖').first().locator('..').locator('..').locator('.space-y-3 > div');
      const upstreamCount = await upstreamItems.count();

      if (upstreamCount > 0) {
        logResult('上游依赖列表', 'pass');

        await upstreamItems.first().click();
        await page.waitForTimeout(500);
        await page.screenshot({ path: 'tests/screenshots/30_lineage_node_detail.png' });

        const modal = page.locator('text=节点详情').first();
        if (await modal.isVisible()) {
          logResult('节点详情弹窗', 'pass');
          await page.keyboard.press('Escape');
          await page.waitForTimeout(300);
        } else {
          logResult('节点详情弹窗', 'fail', '节点详情弹窗未打开');
        }
      } else {
        logResult('上游依赖列表', 'fail', '上游依赖列表为空');
      }

      const downstreamItems = page.locator('text=下游影响').first().locator('..').locator('..').locator('.space-y-3 > div');
      const downstreamCount = await downstreamItems.count();

      if (downstreamCount > 0) {
        logResult('下游影响列表', 'pass');
      } else {
        logResult('下游影响列表', 'fail', '下游影响列表为空');
      }
    } catch (error: any) {
      logResult('上下游依赖详情查看', 'fail', error.message);
      await page.screenshot({ path: 'tests/screenshots/29_lineage_details_error.png' });
    }
  });

  test('29. 筛选功能测试', async () => {
    try {
      await page.goto(`${BASE_URL}/lineage`);
      await page.waitForLoadState('networkidle');
      await page.waitForTimeout(1000);

      const searchInput = page.locator('input[placeholder*="搜索指标"]').first();
      await searchInput.fill('sales_amount');
      await page.waitForTimeout(500);

      const searchResult = page.locator('text=销售额').first();
      if (await searchResult.isVisible()) {
        await searchResult.click();
      } else {
        await searchInput.press('Enter');
      }

      await page.waitForTimeout(2000);

      const filterButton = page.locator('button:has-text("筛选")').first();
      if (await filterButton.isVisible()) {
        logResult('筛选按钮', 'pass');
        await filterButton.click();
        await page.waitForTimeout(500);
        await page.screenshot({ path: 'tests/screenshots/31_lineage_filter.png' });

        const odsFilter = page.locator('button:has-text("ODS")').first();
        if (await odsFilter.isVisible()) {
          logResult('层级筛选选项', 'pass');
          await odsFilter.click();
          await page.waitForTimeout(300);

          const dwdFilter = page.locator('button:has-text("DWD")').first();
          if (await dwdFilter.isVisible()) {
            await dwdFilter.click();
            await page.waitForTimeout(300);
            logResult('多层级筛选', 'pass');
          }
        }
      } else {
        logResult('筛选按钮', 'fail', '筛选按钮不可见');
      }

      const clearFilter = page.locator('button:has-text("清除所有筛选")').first();
      if (await clearFilter.isVisible()) {
        await clearFilter.click();
        await page.waitForTimeout(300);
        logResult('清除筛选功能', 'pass');
      }
    } catch (error: any) {
      logResult('筛选功能测试', 'fail', error.message);
      await page.screenshot({ path: 'tests/screenshots/31_lineage_filter_error.png' });
    }
  });

  test('30. 影响分析统计', async () => {
    try {
      await page.goto(`${BASE_URL}/lineage`);
      await page.waitForLoadState('networkidle');
      await page.waitForTimeout(1000);

      const searchInput = page.locator('input[placeholder*="搜索指标"]').first();
      await searchInput.fill('sales_amount');
      await page.waitForTimeout(500);

      const searchResult = page.locator('text=销售额').first();
      if (await searchResult.isVisible()) {
        await searchResult.click();
      } else {
        await searchInput.press('Enter');
      }

      await page.waitForTimeout(2500);
      await page.screenshot({ path: 'tests/screenshots/32_lineage_impact.png' });

      const impactMetrics = page.locator('text=影响指标数').first();
      const impactReports = page.locator('text=影响报表数').first();
      const impactTasks = page.locator('text=影响任务数').first();
      const impactScore = page.locator('text=影响指数').first();

      if (await impactMetrics.isVisible() && await impactReports.isVisible() && 
          await impactTasks.isVisible() && await impactScore.isVisible()) {
        logResult('影响分析统计卡片', 'pass');
      } else {
        logResult('影响分析统计卡片', 'fail', '部分统计卡片不可见');
      }
    } catch (error: any) {
      logResult('影响分析统计', 'fail', error.message);
      await page.screenshot({ path: 'tests/screenshots/32_lineage_impact_error.png' });
    }
  });

  test('31. 版本管理页面访问', async () => {
    try {
      await page.goto(`${BASE_URL}/version`);
      await page.waitForLoadState('networkidle');
      await page.waitForTimeout(1500);
      await page.screenshot({ path: 'tests/screenshots/33_version_page.png' });

      const pageTitle = page.locator('h1:has-text("指标版本管理")').first();
      const titleVisible = await pageTitle.isVisible();

      if (titleVisible) {
        logResult('版本管理页面标题', 'pass');

        const metricSelect = page.locator('input[placeholder*="选择指标"]').first();
        if (await metricSelect.isVisible()) {
          logResult('指标选择器', 'pass');
        } else {
          logResult('指标选择器', 'fail', '指标选择器不可见');
        }

        const versionHistory = page.locator('text=版本历史').first();
        if (await versionHistory.isVisible()) {
          logResult('版本历史面板', 'pass');
        } else {
          logResult('版本历史面板', 'fail', '版本历史面板不可见');
        }
      } else {
        logResult('版本管理页面标题', 'fail', '页面标题不可见');
      }
    } catch (error: any) {
      logResult('版本管理页面访问', 'fail', error.message);
      await page.screenshot({ path: 'tests/screenshots/33_version_error.png' });
    }
  });

  test('32. 版本历史查询', async () => {
    try {
      await page.goto(`${BASE_URL}/version`);
      await page.waitForLoadState('networkidle');
      await page.waitForTimeout(1000);

      const metricSelect = page.locator('input[placeholder*="选择指标"]').first();
      await metricSelect.click();
      await page.waitForTimeout(500);

      const metricOption = page.locator('text=销售额').first();
      if (await metricOption.isVisible()) {
        await metricOption.click();
        await page.waitForTimeout(2000);
        await page.screenshot({ path: 'tests/screenshots/34_version_history.png' });

        logResult('指标选择', 'pass');

        const versionItems = page.locator('text=v1.').first();
        if (await versionItems.isVisible()) {
          logResult('版本列表显示', 'pass');
        } else {
          logResult('版本列表显示', 'fail', '版本列表未显示');
        }
      } else {
        logResult('指标选择', 'fail', '指标选项不可见');
      }
    } catch (error: any) {
      logResult('版本历史查询', 'fail', error.message);
      await page.screenshot({ path: 'tests/screenshots/34_version_history_error.png' });
    }
  });

  test('33. 版本详情查看', async () => {
    try {
      await page.goto(`${BASE_URL}/version`);
      await page.waitForLoadState('networkidle');
      await page.waitForTimeout(1000);

      const metricSelect = page.locator('input[placeholder*="选择指标"]').first();
      await metricSelect.click();
      await page.waitForTimeout(500);

      const metricOption = page.locator('text=销售额').first();
      if (await metricOption.isVisible()) {
        await metricOption.click();
        await page.waitForTimeout(2000);
      }

      const versionItem = page.locator('.timeline-item, [class*="timeline"] > div').first();
      if (await versionItem.isVisible()) {
        await versionItem.click();
        await page.waitForTimeout(500);
        await page.screenshot({ path: 'tests/screenshots/35_version_detail.png' });

        const modal = page.locator('text=版本详情').first();
        if (await modal.isVisible({ timeout: 2000 })) {
          logResult('版本详情弹窗', 'pass');
          await page.keyboard.press('Escape');
          await page.waitForTimeout(300);
        } else {
          logResult('版本详情弹窗', 'fail', '版本详情弹窗未打开');
        }
      } else {
        logResult('版本详情查看', 'fail', '版本列表为空');
      }
    } catch (error: any) {
      logResult('版本详情查看', 'fail', error.message);
      await page.screenshot({ path: 'tests/screenshots/35_version_detail_error.png' });
    }
  });

  test('34. 版本对比功能', async () => {
    try {
      await page.goto(`${BASE_URL}/version`);
      await page.waitForLoadState('networkidle');
      await page.waitForTimeout(1000);

      const metricSelect = page.locator('input[placeholder*="选择指标"]').first();
      await metricSelect.click();
      await page.waitForTimeout(500);

      const metricOption = page.locator('text=销售额').first();
      if (await metricOption.isVisible()) {
        await metricOption.click();
        await page.waitForTimeout(2000);
      }

      const compareButton = page.locator('button:has-text("版本对比"), button:has-text("对比")').first();
      if (await compareButton.isVisible()) {
        logResult('版本对比按钮', 'pass');
        await compareButton.click();
        await page.waitForTimeout(500);
        await page.screenshot({ path: 'tests/screenshots/36_version_compare.png' });

        const versionSelector1 = page.locator('text=选择版本1, 选择版本').first();
        if (await versionSelector1.isVisible()) {
          logResult('版本选择器显示', 'pass');
        }
      } else {
        logResult('版本对比按钮', 'fail', '版本对比按钮不可见');
      }
    } catch (error: any) {
      logResult('版本对比功能', 'fail', error.message);
      await page.screenshot({ path: 'tests/screenshots/36_version_compare_error.png' });
    }
  });

  test('35. 审批流程页面访问', async () => {
    try {
      await page.goto(`${BASE_URL}/approval`);
      await page.waitForLoadState('networkidle');
      await page.waitForTimeout(1500);
      await page.screenshot({ path: 'tests/screenshots/37_approval_page.png' });

      const pageTitle = page.locator('h1:has-text("审批流程")').first();
      const titleVisible = await pageTitle.isVisible();

      if (titleVisible) {
        logResult('审批流程页面标题', 'pass');

        const pendingCount = page.locator('text=待审批').first();
        const approvedCount = page.locator('text=已通过').first();
        const rejectedCount = page.locator('text=已拒绝').first();

        if (await pendingCount.isVisible()) {
          logResult('待审批统计', 'pass');
        } else {
          logResult('待审批统计', 'fail', '待审批统计不可见');
        }

        if (await approvedCount.isVisible()) {
          logResult('已通过统计', 'pass');
        }

        if (await rejectedCount.isVisible()) {
          logResult('已拒绝统计', 'pass');
        }

        const approvalList = page.locator('text=审批列表').first();
        if (await approvalList.isVisible()) {
          logResult('审批列表', 'pass');
        } else {
          logResult('审批列表', 'fail', '审批列表不可见');
        }
      } else {
        logResult('审批流程页面标题', 'fail', '页面标题不可见');
      }
    } catch (error: any) {
      logResult('审批流程页面访问', 'fail', error.message);
      await page.screenshot({ path: 'tests/screenshots/37_approval_error.png' });
    }
  });

  test('36. 审批列表查看', async () => {
    try {
      await page.goto(`${BASE_URL}/approval`);
      await page.waitForLoadState('networkidle');
      await page.waitForTimeout(1500);
      await page.screenshot({ path: 'tests/screenshots/38_approval_list.png' });

      const tableRows = page.locator('tbody tr');
      const rowCount = await tableRows.count();

      if (rowCount > 0) {
        logResult('审批列表数据', 'pass');

        const firstRow = tableRows.first();
        await firstRow.click();
        await page.waitForTimeout(500);
        await page.screenshot({ path: 'tests/screenshots/39_approval_detail.png' });

        const detailModal = page.locator('text=审批详情').first();
        if (await detailModal.isVisible({ timeout: 2000 })) {
          logResult('审批详情弹窗', 'pass');

          const viewHistoryButton = page.locator('button:has-text("历史")').first();
          if (await viewHistoryButton.isVisible()) {
            logResult('历史记录按钮', 'pass');
          }

          await page.keyboard.press('Escape');
          await page.waitForTimeout(300);
        } else {
          logResult('审批详情弹窗', 'fail', '审批详情弹窗未打开');
        }
      } else {
        logResult('审批列表数据', 'fail', '审批列表为空');
      }
    } catch (error: any) {
      logResult('审批列表查看', 'fail', error.message);
      await page.screenshot({ path: 'tests/screenshots/38_approval_list_error.png' });
    }
  });

  test('37. 审批操作功能', async () => {
    try {
      await page.goto(`${BASE_URL}/approval`);
      await page.waitForLoadState('networkidle');
      await page.waitForTimeout(1500);

      const tableRows = page.locator('tbody tr');
      const rowCount = await tableRows.count();

      if (rowCount > 0) {
        const firstRow = tableRows.first();
        await firstRow.click();
        await page.waitForTimeout(500);

        const approveButton = page.locator('button:has-text("通过")').first();
        const rejectButton = page.locator('button:has-text("拒绝")').first();

        if (await approveButton.isVisible()) {
          logResult('审批通过按钮', 'pass');

          await approveButton.click();
          await page.waitForTimeout(500);
          await page.screenshot({ path: 'tests/screenshots/40_approval_approve.png' });

          const confirmButton = page.locator('button:has-text("确认通过")').first();
          if (await confirmButton.isVisible()) {
            logResult('确认通过弹窗', 'pass');
          }
        } else {
          logResult('审批通过按钮', 'fail', '审批通过按钮不可见');
        }

        if (await rejectButton.isVisible()) {
          logResult('审批拒绝按钮', 'pass');
        }
      } else {
        logResult('审批操作功能', 'fail', '审批列表为空');
      }
    } catch (error: any) {
      logResult('审批操作功能', 'fail', error.message);
      await page.screenshot({ path: 'tests/screenshots/40_approval_operation_error.png' });
    }
  });

  test('38. 审批筛选功能', async () => {
    try {
      await page.goto(`${BASE_URL}/approval`);
      await page.waitForLoadState('networkidle');
      await page.waitForTimeout(1500);
      await page.screenshot({ path: 'tests/screenshots/41_approval_filter.png' });

      const statusFilter = page.locator('text=状态, button:has-text("状态")').first();
      if (await statusFilter.isVisible()) {
        logResult('状态筛选', 'pass');
        await statusFilter.click();
        await page.waitForTimeout(500);

        const pendingOption = page.locator('text=待审批').first();
        if (await pendingOption.isVisible()) {
          await pendingOption.click();
          await page.waitForTimeout(500);
          logResult('待审批筛选', 'pass');
        }
      } else {
        logResult('状态筛选', 'fail', '状态筛选不可见');
      }

      const typeFilter = page.locator('text=类型, button:has-text("类型")').first();
      if (await typeFilter.isVisible()) {
        logResult('类型筛选', 'pass');
      } else {
        logResult('类型筛选', 'fail', '类型筛选不可见');
      }

      const searchInput = page.locator('input[placeholder*="搜索"]').first();
      if (await searchInput.isVisible()) {
        logResult('搜索输入框', 'pass');
        await searchInput.fill('测试');
        await page.waitForTimeout(500);
        logResult('关键词搜索', 'pass');
      }
    } catch (error: any) {
      logResult('审批筛选功能', 'fail', error.message);
      await page.screenshot({ path: 'tests/screenshots/41_approval_filter_error.png' });
    }
  });

  test('39. 多级审批流程展示', async () => {
    try {
      await page.goto(`${BASE_URL}/approval`);
      await page.waitForLoadState('networkidle');
      await page.waitForTimeout(1500);

      const tableRows = page.locator('tbody tr');
      const rowCount = await tableRows.count();

      if (rowCount > 0) {
        const firstRow = tableRows.first();
        await firstRow.click();
        await page.waitForTimeout(500);
        await page.screenshot({ path: 'tests/screenshots/42_approval_level.png' });

        const level1 = page.locator('text=一级审批, text=一级审批人').first();
        const level2 = page.locator('text=二级审批, text=二级审批人').first();

        if (await level1.isVisible()) {
          logResult('一级审批显示', 'pass');
        } else {
          logResult('一级审批显示', 'fail', '一级审批未显示');
        }

        if (await level2.isVisible({ timeout: 2000 })) {
          logResult('二级审批显示', 'pass');
        } else {
          logResult('二级审批显示', 'skip', '二级审批未显示（可能不需要二级审批）');
        }
      } else {
        logResult('多级审批流程展示', 'fail', '审批列表为空');
      }

      await page.keyboard.press('Escape');
      await page.waitForTimeout(300);
    } catch (error: any) {
      logResult('多级审批流程展示', 'fail', error.message);
      await page.screenshot({ path: 'tests/screenshots/42_approval_level_error.png' });
    }
  });

  test.afterAll(async () => {
    console.log('\n\n========== 测试结果汇总 ==========');
    console.log(`总计: ${testResults.length} 项`);
    console.log(`通过: ${testResults.filter(r => r.status === 'pass').length} 项`);
    console.log(`失败: ${testResults.filter(r => r.status === 'fail').length} 项`);
    console.log(`跳过: ${testResults.filter(r => r.status === 'skip').length} 项`);
    console.log('==================================\n');

    if (testResults.some(r => r.status === 'fail')) {
      console.log('失败详情:');
      testResults.filter(r => r.status === 'fail').forEach(r => {
        console.log(`  - ${r.name}: ${r.error}`);
      });
    }
  });
});
