import { useRef } from 'react'
import {
  ProTable,
  type ActionType,
  type ProColumns,
} from '@ant-design/pro-components'
import { Tag, Typography, Tooltip } from 'antd'
import dayjs from 'dayjs'

const { Text } = Typography

interface AuditLog {
  id: number
  adminId: number
  adminName: string
  adminRole: string
  action: string
  actionLabel: string
  targetType: string
  targetId: string
  detail: string
  ip: string
  userAgent: string
  createdAt: string
  result: 'success' | 'failed'
}

const actionColorMap: Record<string, string> = {
  CREATE: 'green',
  UPDATE: 'blue',
  DELETE: 'red',
  APPROVE: 'cyan',
  REJECT: 'orange',
  BAN: 'volcano',
  UNBAN: 'lime',
  LOGIN: 'geekblue',
  LOGOUT: 'default',
  EXPORT: 'purple',
  PUBLISH: 'success',
}

const targetTypeMap: Record<string, string> = {
  USER: 'C端用户',
  COMPANY: 'B端企业',
  JOB: '职位',
  TICKET: '工单',
  POLICY: '政策内容',
  FAQ: 'FAQ',
  DICT: '数据字典',
  ROLE: '角色权限',
  FUND_PARAM: '残保金参数',
  MESSAGE: '消息推送',
  CONTRACT: '电子合同',
  ALERT: '异常预警',
  SYSTEM: '系统配置',
}

const MOCK_LOGS: AuditLog[] = [
  { id: 1, adminId: 1, adminName: '超管张三', adminRole: 'SUPER_ADMIN', action: 'APPROVE', actionLabel: '通过审核', targetType: 'COMPANY', targetId: '42', detail: '通过企业"北京科技有限公司"的入驻审核', ip: '192.168.1.100', userAgent: 'Chrome 120', createdAt: dayjs().subtract(5, 'minute').toISOString(), result: 'success' },
  { id: 2, adminId: 2, adminName: '管理员李四', adminRole: 'ADMIN', action: 'BAN', actionLabel: '封禁用户', targetType: 'USER', targetId: '1023', detail: '封禁用户 ID=1023（发布虚假信息）', ip: '10.0.0.22', userAgent: 'Chrome 120', createdAt: dayjs().subtract(15, 'minute').toISOString(), result: 'success' },
  { id: 3, adminId: 3, adminName: '审核员王五', adminRole: 'REVIEWER', action: 'REJECT', actionLabel: '驳回职位', targetType: 'JOB', targetId: '8891', detail: '驳回职位 ID=8891，原因：职位描述含有歧视性内容', ip: '172.16.0.5', userAgent: 'Firefox 121', createdAt: dayjs().subtract(30, 'minute').toISOString(), result: 'success' },
  { id: 4, adminId: 2, adminName: '管理员李四', adminRole: 'ADMIN', action: 'UPDATE', actionLabel: '更新参数', targetType: 'FUND_PARAM', targetId: '3', detail: '更新北京市2025年度残保金参数：avgWage 146000→148656', ip: '10.0.0.22', userAgent: 'Chrome 120', createdAt: dayjs().subtract(1, 'hour').toISOString(), result: 'success' },
  { id: 5, adminId: 1, adminName: '超管张三', adminRole: 'SUPER_ADMIN', action: 'CREATE', actionLabel: '新增角色', targetType: 'ROLE', targetId: '5', detail: '创建新角色"内容编辑员"', ip: '192.168.1.100', userAgent: 'Chrome 120', createdAt: dayjs().subtract(2, 'hour').toISOString(), result: 'success' },
  { id: 6, adminId: 3, adminName: '审核员王五', adminRole: 'REVIEWER', action: 'APPROVE', actionLabel: '通过审核', targetType: 'USER', targetId: '2056', detail: '通过用户 ID=2056 的残疾证审核', ip: '172.16.0.5', userAgent: 'Firefox 121', createdAt: dayjs().subtract(2, 'hour').toISOString(), result: 'success' },
  { id: 7, adminId: 2, adminName: '管理员李四', adminRole: 'ADMIN', action: 'PUBLISH', actionLabel: '发布内容', targetType: 'POLICY', targetId: '15', detail: '发布政策内容"关于推进残疾人就业的若干意见"', ip: '10.0.0.22', userAgent: 'Chrome 120', createdAt: dayjs().subtract(3, 'hour').toISOString(), result: 'success' },
  { id: 8, adminId: 4, adminName: '审计员赵六', adminRole: 'AUDITOR', action: 'EXPORT', actionLabel: '导出数据', targetType: 'USER', targetId: '-', detail: '导出C端用户列表CSV，过滤条件：disabilityCertStatus=pending', ip: '192.168.1.200', userAgent: 'Chrome 119', createdAt: dayjs().subtract(4, 'hour').toISOString(), result: 'success' },
  { id: 9, adminId: 1, adminName: '超管张三', adminRole: 'SUPER_ADMIN', action: 'DELETE', actionLabel: '删除数据', targetType: 'DICT', targetId: '88', detail: '删除字典项：industry.obsolete', ip: '192.168.1.100', userAgent: 'Chrome 120', createdAt: dayjs().subtract(5, 'hour').toISOString(), result: 'success' },
  { id: 10, adminId: 2, adminName: '管理员李四', adminRole: 'ADMIN', action: 'UPDATE', actionLabel: '调整诚信分', targetType: 'COMPANY', targetId: '18', detail: '调整企业 ID=18 诚信分：+5，原因：主动配合整改', ip: '10.0.0.22', userAgent: 'Chrome 120', createdAt: dayjs().subtract(6, 'hour').toISOString(), result: 'success' },
  { id: 11, adminId: 3, adminName: '审核员王五', adminRole: 'REVIEWER', action: 'REJECT', actionLabel: '驳回企业', targetType: 'COMPANY', targetId: '55', detail: '驳回企业审核，原因：营业执照与提交信息不符', ip: '172.16.0.5', userAgent: 'Firefox 121', createdAt: dayjs().subtract(8, 'hour').toISOString(), result: 'success' },
  { id: 12, adminId: 2, adminName: '管理员李四', adminRole: 'ADMIN', action: 'LOGIN', actionLabel: '登录系统', targetType: 'SYSTEM', targetId: '-', detail: '管理员登录后台管理系统', ip: '10.0.0.22', userAgent: 'Chrome 120', createdAt: dayjs().subtract(9, 'hour').toISOString(), result: 'success' },
  { id: 13, adminId: 5, adminName: '管理员钱七', adminRole: 'ADMIN', action: 'DELETE', actionLabel: '删除数据', targetType: 'POLICY', targetId: '8', detail: '尝试删除已发布的政策内容（操作被拦截）', ip: '10.0.0.55', userAgent: 'Edge 120', createdAt: dayjs().subtract(10, 'hour').toISOString(), result: 'failed' },
  { id: 14, adminId: 1, adminName: '超管张三', adminRole: 'SUPER_ADMIN', action: 'UPDATE', actionLabel: '修改权限', targetType: 'ROLE', targetId: '3', detail: '修改"审核专员"角色权限：新增 companies:integrity:adjust', ip: '192.168.1.100', userAgent: 'Chrome 120', createdAt: dayjs().subtract(1, 'day').toISOString(), result: 'success' },
  { id: 15, adminId: 3, adminName: '审核员王五', adminRole: 'REVIEWER', action: 'APPROVE', actionLabel: '批量审核', targetType: 'JOB', targetId: '批量(12条)', detail: '批量通过12个职位审核', ip: '172.16.0.5', userAgent: 'Firefox 121', createdAt: dayjs().subtract(1, 'day').toISOString(), result: 'success' },
]

export default function AuditLogPage() {
  const actionRef = useRef<ActionType>()

  const columns: ProColumns<AuditLog>[] = [
    {
      title: 'ID',
      dataIndex: 'id',
      width: 65,
      search: false,
    },
    {
      title: '操作人',
      dataIndex: 'adminName',
      width: 120,
      render: (_, record) => (
        <div>
          <div style={{ fontWeight: 500 }}>{record.adminName}</div>
          <Text type="secondary" style={{ fontSize: 12 }}>{record.adminRole}</Text>
        </div>
      ),
    },
    {
      title: '操作类型',
      dataIndex: 'action',
      width: 110,
      filters: true,
      valueEnum: {
        CREATE: { text: '新增' },
        UPDATE: { text: '修改' },
        DELETE: { text: '删除' },
        APPROVE: { text: '通过审核' },
        REJECT: { text: '驳回' },
        BAN: { text: '封禁' },
        UNBAN: { text: '解封' },
        LOGIN: { text: '登录' },
        EXPORT: { text: '导出' },
        PUBLISH: { text: '发布' },
      },
      render: (_, record) => (
        <Tag color={actionColorMap[record.action] || 'default'}>
          {record.actionLabel}
        </Tag>
      ),
    },
    {
      title: '目标类型',
      dataIndex: 'targetType',
      width: 110,
      filters: true,
      valueEnum: Object.fromEntries(
        Object.entries(targetTypeMap).map(([k, v]) => [k, { text: v }])
      ),
      render: (val) => (
        <Tag>{targetTypeMap[val as string] || val as string}</Tag>
      ),
    },
    {
      title: '目标ID',
      dataIndex: 'targetId',
      width: 90,
      search: false,
      render: (val) => (
        <Text code style={{ fontSize: 12 }}>{val as string}</Text>
      ),
    },
    {
      title: '操作详情',
      dataIndex: 'detail',
      ellipsis: true,
      search: false,
      render: (val) => (
        <Tooltip title={val as string}>
          <span>{val as string}</span>
        </Tooltip>
      ),
    },
    {
      title: '结果',
      dataIndex: 'result',
      width: 80,
      search: false,
      filters: true,
      valueEnum: {
        success: { text: '成功', status: 'Success' },
        failed: { text: '失败', status: 'Error' },
      },
      render: (val) => (
        <Tag color={val === 'success' ? 'success' : 'error'}>
          {val === 'success' ? '成功' : '失败'}
        </Tag>
      ),
    },
    {
      title: 'IP地址',
      dataIndex: 'ip',
      width: 130,
      search: false,
      render: (val) => (
        <Text type="secondary" style={{ fontSize: 12 }}>{val as string}</Text>
      ),
    },
    {
      title: '操作时间',
      dataIndex: 'createdAt',
      width: 160,
      valueType: 'dateTimeRange',
      render: (_, record) => (
        <Tooltip title={dayjs(record.createdAt).format('YYYY-MM-DD HH:mm:ss')}>
          <span>{dayjs(record.createdAt).format('MM-DD HH:mm:ss')}</span>
        </Tooltip>
      ),
      sorter: (a, b) => dayjs(a.createdAt).unix() - dayjs(b.createdAt).unix(),
      defaultSortOrder: 'descend',
    },
  ]

  return (
    <div style={{ padding: 24 }}>
      <ProTable<AuditLog>
        rowKey="id"
        headerTitle="操作审计日志"
        actionRef={actionRef}
        columns={columns}
        request={async (params) => {
          // Simulate filtering
          let filtered = [...MOCK_LOGS]

          if (params.adminName) {
            filtered = filtered.filter((l) =>
              l.adminName.includes(params.adminName as string)
            )
          }
          if (params.action) {
            filtered = filtered.filter((l) => l.action === params.action)
          }
          if (params.targetType) {
            filtered = filtered.filter((l) => l.targetType === params.targetType)
          }
          if (params.createdAt) {
            const [start, end] = params.createdAt as [string, string]
            if (start) filtered = filtered.filter((l) => dayjs(l.createdAt).isAfter(dayjs(start)))
            if (end) filtered = filtered.filter((l) => dayjs(l.createdAt).isBefore(dayjs(end)))
          }

          const page = params.current ?? 1
          const pageSize = params.pageSize ?? 20
          const paginated = filtered.slice((page - 1) * pageSize, page * pageSize)
          return { data: paginated, total: filtered.length, success: true }
        }}
        pagination={{ defaultPageSize: 20, showQuickJumper: true }}
        search={{ labelWidth: 'auto' }}
        options={{ reload: true, density: true }}
        scroll={{ x: 1200 }}
        toolbar={{
          subTitle: (
            <Text type="secondary" style={{ fontSize: 13 }}>
              审计日志为只读记录，不可修改或删除
            </Text>
          ),
        }}
      />
    </div>
  )
}
