import { useRef } from 'react'
import { ProTable, type ActionType, type ProColumns } from '@ant-design/pro-components'
import { Tag, Button, Space, message } from 'antd'
import { EyeOutlined, DownloadOutlined } from '@ant-design/icons'
import dayjs from 'dayjs'

interface Contract {
  id: number
  contractNo: string
  userId: number
  userName: string
  companyId: number
  companyName: string
  jobTitle: string
  signedAt?: string
  expiredAt?: string
  status: 'pending' | 'signed' | 'expired' | 'cancelled'
  createdAt: string
}

const statusMap = {
  pending: { color: 'processing', text: '待签署' },
  signed: { color: 'success', text: '已签署' },
  expired: { color: 'default', text: '已过期' },
  cancelled: { color: 'error', text: '已撤销' },
}

const MOCK_CONTRACTS: Contract[] = Array.from({ length: 30 }, (_, i) => ({
  id: i + 1,
  contractNo: `EP${dayjs().format('YYYYMM')}${String(10000 + i).slice(1)}`,
  userId: i + 1,
  userName: `求职者${i + 1}`,
  companyId: (i % 10) + 1,
  companyName: `示例企业${(i % 10) + 1}有限公司`,
  jobTitle: ['文员助理', '客服专员', '数据录入员', '仓库管理员'][i % 4],
  signedAt: i % 3 !== 0 ? dayjs().subtract(i, 'day').toISOString() : undefined,
  expiredAt: i % 3 !== 0 ? dayjs().add(365 - i * 2, 'day').toISOString() : undefined,
  status: (['pending', 'signed', 'signed', 'expired'] as const)[i % 4],
  createdAt: dayjs().subtract(i + 5, 'day').toISOString(),
}))

export default function ContractsPage() {
  const actionRef = useRef<ActionType>()

  const columns: ProColumns<Contract>[] = [
    { title: '合同编号', dataIndex: 'contractNo', width: 160, ellipsis: true },
    { title: '求职者', dataIndex: 'userName', width: 100 },
    { title: '企业', dataIndex: 'companyName', ellipsis: true },
    { title: '职位', dataIndex: 'jobTitle', width: 130, search: false },
    {
      title: '状态',
      dataIndex: 'status',
      width: 100,
      filters: true,
      valueEnum: {
        pending: { text: '待签署' },
        signed: { text: '已签署' },
        expired: { text: '已过期' },
        cancelled: { text: '已撤销' },
      },
      render: (_, record) => {
        const cfg = statusMap[record.status]
        return <Tag color={cfg.color}>{cfg.text}</Tag>
      },
    },
    {
      title: '签署时间',
      dataIndex: 'signedAt',
      width: 150,
      search: false,
      render: (val) => val ? dayjs(val as string).format('YYYY-MM-DD') : '-',
    },
    {
      title: '到期时间',
      dataIndex: 'expiredAt',
      width: 150,
      search: false,
      render: (val) => val ? dayjs(val as string).format('YYYY-MM-DD') : '-',
    },
    {
      title: '创建时间',
      dataIndex: 'createdAt',
      width: 150,
      search: false,
      render: (val) => dayjs(val as string).format('YYYY-MM-DD'),
    },
    {
      title: '操作',
      width: 120,
      search: false,
      render: (_, record) => (
        <Space>
          <Button size="small" type="link" icon={<EyeOutlined />} onClick={() => message.info(`查看合同 ${record.contractNo}`)}>
            查看
          </Button>
          {record.status === 'signed' && (
            <Button size="small" type="link" icon={<DownloadOutlined />} onClick={() => message.info('下载功能开发中')}>
              下载
            </Button>
          )}
        </Space>
      ),
    },
  ]

  return (
    <div style={{ padding: 24 }}>
      <ProTable<Contract>
        rowKey="id"
        headerTitle="电子合同管理"
        actionRef={actionRef}
        columns={columns}
        request={async (params) => {
          const filtered = MOCK_CONTRACTS.slice(
            ((params.current ?? 1) - 1) * (params.pageSize ?? 20),
            (params.current ?? 1) * (params.pageSize ?? 20),
          )
          return { data: filtered, total: MOCK_CONTRACTS.length, success: true }
        }}
        pagination={{ defaultPageSize: 20 }}
        search={{ labelWidth: 'auto' }}
        options={{ reload: true }}
      />
    </div>
  )
}
