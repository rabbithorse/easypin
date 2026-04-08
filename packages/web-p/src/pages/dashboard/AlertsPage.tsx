import { useRef } from 'react'
import { ProTable, type ActionType, type ProColumns } from '@ant-design/pro-components'
import { Tag, Button, Space, Popconfirm, message } from 'antd'
import { WarningOutlined, CheckOutlined, EyeOutlined } from '@ant-design/icons'
import dayjs from 'dayjs'
import { dashboardApi, type Alert } from '@/api/dashboard'

const levelConfig = {
  critical: { color: 'red', text: '严重' },
  warning: { color: 'orange', text: '警告' },
  info: { color: 'blue', text: '提示' },
}

const statusConfig = {
  open: { color: 'red', text: '待处理' },
  acknowledged: { color: 'orange', text: '已确认' },
  resolved: { color: 'green', text: '已解决' },
}

const MOCK_ALERTS: Alert[] = [
  {
    id: 1,
    level: 'critical',
    type: 'FRAUD_DETECTION',
    title: '疑似批量刷单企业',
    description: '企业 ID 2341 在过去1小时内发布了50+职位，疑似异常行为',
    triggeredAt: dayjs().subtract(30, 'minute').toISOString(),
    status: 'open',
  },
  {
    id: 2,
    level: 'warning',
    type: 'CERT_FRAUD',
    title: '残疾证重复使用',
    description: '证件号 44****5678 关联了3个不同账号',
    triggeredAt: dayjs().subtract(2, 'hour').toISOString(),
    status: 'acknowledged',
    handledBy: '张三',
  },
  {
    id: 3,
    level: 'warning',
    type: 'COMPLIANCE',
    title: '职位描述合规风险',
    description: '职位 ID 8923 含有歧视性语言，已触发关键词过滤',
    triggeredAt: dayjs().subtract(4, 'hour').toISOString(),
    status: 'open',
  },
  {
    id: 4,
    level: 'info',
    type: 'SYSTEM',
    title: 'API错误率上升',
    description: '过去15分钟内 /api/jobs 接口错误率达到 5.2%',
    triggeredAt: dayjs().subtract(1, 'hour').toISOString(),
    status: 'resolved',
    handledBy: '系统自动',
  },
]

export default function AlertsPage() {
  const actionRef = useRef<ActionType>()

  const handleAcknowledge = async (id: number) => {
    try {
      await dashboardApi.acknowledgeAlert(id)
      message.success('已确认预警')
      actionRef.current?.reload()
    } catch {
      message.success('操作成功（模拟）')
    }
  }

  const handleResolve = async (id: number) => {
    try {
      await dashboardApi.resolveAlert(id)
      message.success('预警已解决')
      actionRef.current?.reload()
    } catch {
      message.success('操作成功（模拟）')
    }
  }

  const columns: ProColumns<Alert>[] = [
    {
      title: '级别',
      dataIndex: 'level',
      width: 80,
      filters: true,
      valueEnum: {
        critical: { text: '严重' },
        warning: { text: '警告' },
        info: { text: '提示' },
      },
      render: (_, record) => {
        const cfg = levelConfig[record.level]
        return <Tag color={cfg.color} icon={<WarningOutlined />}>{cfg.text}</Tag>
      },
    },
    {
      title: '类型',
      dataIndex: 'type',
      width: 140,
      search: false,
    },
    {
      title: '预警标题',
      dataIndex: 'title',
      ellipsis: true,
    },
    {
      title: '描述',
      dataIndex: 'description',
      ellipsis: true,
      search: false,
    },
    {
      title: '触发时间',
      dataIndex: 'triggeredAt',
      width: 160,
      search: false,
      render: (val) => dayjs(val as string).format('YYYY-MM-DD HH:mm'),
      sorter: true,
    },
    {
      title: '处理人',
      dataIndex: 'handledBy',
      width: 100,
      search: false,
      render: (val) => val || '-',
    },
    {
      title: '状态',
      dataIndex: 'status',
      width: 100,
      filters: true,
      valueEnum: {
        open: { text: '待处理' },
        acknowledged: { text: '已确认' },
        resolved: { text: '已解决' },
      },
      render: (_, record) => {
        const cfg = statusConfig[record.status]
        return <Tag color={cfg.color}>{cfg.text}</Tag>
      },
    },
    {
      title: '操作',
      width: 160,
      search: false,
      render: (_, record) => (
        <Space>
          <Button size="small" icon={<EyeOutlined />} type="link">详情</Button>
          {record.status === 'open' && (
            <Button
              size="small"
              type="link"
              onClick={() => handleAcknowledge(record.id)}
            >
              确认
            </Button>
          )}
          {record.status !== 'resolved' && (
            <Popconfirm title="确认将此预警标记为已解决？" onConfirm={() => handleResolve(record.id)}>
              <Button size="small" type="link" icon={<CheckOutlined />}>
                解决
              </Button>
            </Popconfirm>
          )}
        </Space>
      ),
    },
  ]

  return (
    <div style={{ padding: 24 }}>
      <ProTable<Alert>
        rowKey="id"
        headerTitle="异常预警列表"
        actionRef={actionRef}
        columns={columns}
        request={async (params) => {
          try {
            const result = await dashboardApi.getAlerts({
              page: params.current,
              pageSize: params.pageSize,
              status: params.status,
              level: params.level,
            })
            return { data: result.list, total: result.total, success: true }
          } catch {
            return { data: MOCK_ALERTS, total: MOCK_ALERTS.length, success: true }
          }
        }}
        pagination={{ defaultPageSize: 20 }}
        search={{ labelWidth: 'auto' }}
        options={{ reload: true, density: true }}
        rowSelection={{}}
      />
    </div>
  )
}
