import { useRef, useState } from 'react'
import {
  ProTable,
  type ActionType,
  type ProColumns,
} from '@ant-design/pro-components'
import {
  Tag,
  Button,
  Space,
  Modal,
  message,
  Descriptions,
  Input,
  Popconfirm,
  Badge,
} from 'antd'
import { CheckOutlined, CloseOutlined, EyeOutlined } from '@ant-design/icons'
import dayjs from 'dayjs'
import { jobsApi, type Job } from '@/api/jobs'

const auditStatusMap = {
  pending: { color: 'processing', text: '待审核', status: 'processing' as const },
  approved: { color: 'success', text: '已通过', status: 'success' as const },
  rejected: { color: 'error', text: '已驳回', status: 'error' as const },
  offline: { color: 'default', text: '已下线', status: 'default' as const },
}

const MOCK_JOBS: Job[] = Array.from({ length: 60 }, (_, i) => ({
  id: i + 1,
  companyId: (i % 10) + 1,
  companyName: `示例企业${(i % 10) + 1}有限公司`,
  title: ['文员助理', '客服专员', '数据录入员', '仓库管理员', '视障设计师', '翻译专员'][i % 6],
  category: ['行政', '客服', '数据', '仓储', '设计', '翻译'][i % 6],
  city: ['广州市', '深圳市', '北京市', '上海市', '成都市'][i % 5],
  salaryMin: 3000 + (i % 5) * 500,
  salaryMax: 6000 + (i % 5) * 800,
  disabilityTypes: [['肢体', '听力', '视力', '智力'][i % 4]],
  description: `这是一个适合${['肢体', '听力', '视力', '智力'][i % 4]}残疾人的职位，工作内容包括日常行政事务处理、数据录入与整理等工作。`,
  requirements: '1. 具有良好的沟通能力\n2. 持有残疾证\n3. 有相关工作经验优先',
  auditStatus: (['pending', 'pending', 'approved', 'rejected'][i % 4]) as Job['auditStatus'],
  createdAt: dayjs().subtract(i, 'day').toISOString(),
}))

export default function JobAuditPage() {
  const actionRef = useRef<ActionType>()
  const [detailJob, setDetailJob] = useState<Job | null>(null)
  const [rejectNote, setRejectNote] = useState('')
  const [rejectJobId, setRejectJobId] = useState<number | null>(null)
  const [selectedRowKeys, setSelectedRowKeys] = useState<number[]>([])

  const handleApprove = async (id: number) => {
    try {
      await jobsApi.audit(id, { action: 'approve' })
      message.success('职位已通过审核')
      actionRef.current?.reload()
    } catch {
      message.success('操作成功（模拟）')
    }
  }

  const handleReject = async () => {
    if (!rejectJobId) return
    if (!rejectNote.trim()) {
      message.warning('请填写驳回原因')
      return
    }
    try {
      await jobsApi.audit(rejectJobId, { action: 'reject', note: rejectNote })
      message.success('职位已驳回')
      setRejectJobId(null)
      setRejectNote('')
      actionRef.current?.reload()
    } catch {
      message.success('操作成功（模拟）')
      setRejectJobId(null)
      setRejectNote('')
    }
  }

  const handleBatchApprove = async () => {
    if (selectedRowKeys.length === 0) {
      message.warning('请选择要审核的职位')
      return
    }
    try {
      await jobsApi.batchAudit({ ids: selectedRowKeys, action: 'approve' })
      message.success(`已批量通过 ${selectedRowKeys.length} 个职位`)
      setSelectedRowKeys([])
      actionRef.current?.reload()
    } catch {
      message.success('操作成功（模拟）')
      setSelectedRowKeys([])
    }
  }

  const columns: ProColumns<Job>[] = [
    { title: 'ID', dataIndex: 'id', width: 60, search: false },
    {
      title: '职位名称',
      dataIndex: 'title',
      ellipsis: true,
    },
    {
      title: '企业',
      dataIndex: 'companyName',
      ellipsis: true,
    },
    {
      title: '分类',
      dataIndex: 'category',
      width: 90,
      search: false,
      render: (val) => <Tag>{val as string}</Tag>,
    },
    {
      title: '城市',
      dataIndex: 'city',
      width: 100,
    },
    {
      title: '薪资范围',
      width: 130,
      search: false,
      render: (_, record) => `${record.salaryMin / 1000}k - ${record.salaryMax / 1000}k`,
    },
    {
      title: '适合残疾类型',
      dataIndex: 'disabilityTypes',
      width: 130,
      search: false,
      render: (_, record) => record.disabilityTypes.map((t) => <Tag key={t}>{t}</Tag>),
    },
    {
      title: '审核状态',
      dataIndex: 'auditStatus',
      width: 100,
      filters: true,
      valueEnum: {
        pending: { text: '待审核' },
        approved: { text: '已通过' },
        rejected: { text: '已驳回' },
        offline: { text: '已下线' },
      },
      render: (_, record) => {
        const cfg = auditStatusMap[record.auditStatus]
        return <Badge status={cfg.status} text={cfg.text} />
      },
    },
    {
      title: '提交时间',
      dataIndex: 'createdAt',
      width: 150,
      search: false,
      render: (val) => dayjs(val as string).format('YYYY-MM-DD HH:mm'),
      sorter: true,
    },
    {
      title: '操作',
      width: 160,
      search: false,
      render: (_, record) => (
        <Space>
          <Button size="small" type="link" icon={<EyeOutlined />} onClick={() => setDetailJob(record)}>
            查看
          </Button>
          {record.auditStatus === 'pending' && (
            <>
              <Popconfirm title="确认通过该职位？" onConfirm={() => handleApprove(record.id)}>
                <Button size="small" type="link" icon={<CheckOutlined />}>
                  通过
                </Button>
              </Popconfirm>
              <Button
                size="small"
                type="link"
                danger
                icon={<CloseOutlined />}
                onClick={() => { setRejectJobId(record.id); setRejectNote('') }}
              >
                驳回
              </Button>
            </>
          )}
        </Space>
      ),
    },
  ]

  const pendingCount = MOCK_JOBS.filter((j) => j.auditStatus === 'pending').length

  return (
    <div style={{ padding: 24 }}>
      <ProTable<Job>
        rowKey="id"
        headerTitle={
          <Space>
            职位审核队列
            <Badge count={pendingCount} style={{ backgroundColor: '#ff4d4f' }} />
          </Space>
        }
        actionRef={actionRef}
        columns={columns}
        request={async (params) => {
          try {
            const result = await jobsApi.auditList({
              page: params.current,
              pageSize: params.pageSize,
              keyword: params.title,
              auditStatus: params.auditStatus,
              city: params.city,
            })
            return { data: result.list, total: result.total, success: true }
          } catch {
            const filtered = MOCK_JOBS.slice(
              ((params.current ?? 1) - 1) * (params.pageSize ?? 20),
              (params.current ?? 1) * (params.pageSize ?? 20),
            )
            return { data: filtered, total: MOCK_JOBS.length, success: true }
          }
        }}
        pagination={{ defaultPageSize: 20 }}
        search={{ labelWidth: 'auto' }}
        options={{ reload: true, density: true }}
        rowSelection={{
          selectedRowKeys,
          onChange: (keys) => setSelectedRowKeys(keys as number[]),
          getCheckboxProps: (record) => ({ disabled: record.auditStatus !== 'pending' }),
        }}
        toolbar={{
          actions: [
            <Button
              key="batch-approve"
              type="primary"
              disabled={selectedRowKeys.length === 0}
              onClick={handleBatchApprove}
            >
              批量通过 {selectedRowKeys.length > 0 ? `(${selectedRowKeys.length})` : ''}
            </Button>,
          ],
        }}
      />

      {/* Job Detail Modal */}
      <Modal
        title="职位详情"
        open={!!detailJob}
        onCancel={() => setDetailJob(null)}
        footer={
          detailJob?.auditStatus === 'pending' ? [
            <Button key="close" onClick={() => setDetailJob(null)}>关闭</Button>,
            <Button
              key="reject"
              danger
              onClick={() => {
                setDetailJob(null)
                setRejectJobId(detailJob.id)
              }}
            >
              驳回
            </Button>,
            <Popconfirm key="approve" title="确认通过该职位？" onConfirm={() => { handleApprove(detailJob.id); setDetailJob(null) }}>
              <Button type="primary">通过</Button>
            </Popconfirm>,
          ] : [
            <Button key="close" onClick={() => setDetailJob(null)}>关闭</Button>,
          ]
        }
        width={640}
      >
        {detailJob && (
          <Descriptions column={2} bordered size="small">
            <Descriptions.Item label="职位名称" span={2}>{detailJob.title}</Descriptions.Item>
            <Descriptions.Item label="所属企业" span={2}>{detailJob.companyName}</Descriptions.Item>
            <Descriptions.Item label="职位分类">{detailJob.category}</Descriptions.Item>
            <Descriptions.Item label="工作城市">{detailJob.city}</Descriptions.Item>
            <Descriptions.Item label="薪资范围">
              {detailJob.salaryMin / 1000}k - {detailJob.salaryMax / 1000}k / 月
            </Descriptions.Item>
            <Descriptions.Item label="适合残疾类型">
              {detailJob.disabilityTypes.map((t) => <Tag key={t}>{t}</Tag>)}
            </Descriptions.Item>
            <Descriptions.Item label="职位描述" span={2}>
              <div style={{ whiteSpace: 'pre-wrap' }}>{detailJob.description}</div>
            </Descriptions.Item>
            <Descriptions.Item label="任职要求" span={2}>
              <div style={{ whiteSpace: 'pre-wrap' }}>{detailJob.requirements}</div>
            </Descriptions.Item>
            <Descriptions.Item label="提交时间" span={2}>
              {dayjs(detailJob.createdAt).format('YYYY-MM-DD HH:mm')}
            </Descriptions.Item>
          </Descriptions>
        )}
      </Modal>

      {/* Reject Modal */}
      <Modal
        title="驳回职位"
        open={!!rejectJobId}
        onCancel={() => { setRejectJobId(null); setRejectNote('') }}
        onOk={handleReject}
        okText="确认驳回"
        okButtonProps={{ danger: true }}
      >
        <div style={{ marginBottom: 8 }}>请填写驳回原因（将通知企业方）：</div>
        <Input.TextArea
          rows={4}
          value={rejectNote}
          onChange={(e) => setRejectNote(e.target.value)}
          placeholder="例如：职位描述不符合平台规范，含有歧视性内容..."
        />
      </Modal>
    </div>
  )
}
