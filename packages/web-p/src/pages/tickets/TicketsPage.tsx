import { useState } from 'react'
import {
  ProTable,
  type ProColumns,
  ModalForm,
  ProFormSelect,
  ProFormTextArea,
} from '@ant-design/pro-components'
import { Tag, Button, Space, Drawer, Descriptions, message, Typography } from 'antd'
import { EyeOutlined, EditOutlined } from '@ant-design/icons'
import dayjs from 'dayjs'

const { Text } = Typography

type TicketType = 'complaint' | 'suggestion' | 'issue'
type TicketStatus = 'pending' | 'processing' | 'closed'

interface Ticket {
  id: string
  userId: number
  userName: string
  userPhone: string
  type: TicketType
  title: string
  content: string
  status: TicketStatus
  reply?: string
  handledBy?: string
  handledAt?: string
  createdAt: string
}

const typeMap: Record<TicketType, { color: string; text: string }> = {
  complaint: { color: 'red', text: '投诉' },
  suggestion: { color: 'blue', text: '建议' },
  issue: { color: 'orange', text: '问题' },
}

const statusMap: Record<TicketStatus, { color: string; text: string }> = {
  pending: { color: 'error', text: '待处理' },
  processing: { color: 'processing', text: '处理中' },
  closed: { color: 'success', text: '已关闭' },
}

const MOCK_TICKETS: Ticket[] = [
  {
    id: 'TK20240101001',
    userId: 101,
    userName: '李明',
    userPhone: '13800138001',
    type: 'complaint',
    title: '企业招聘存在歧视',
    content: '某企业在招聘中明确要求"四肢健全"，明显歧视残疾求职者，请平台处理。',
    status: 'pending',
    createdAt: dayjs().subtract(1, 'hour').toISOString(),
  },
  {
    id: 'TK20240101002',
    userId: 102,
    userName: '王芳',
    userPhone: '13900139002',
    type: 'issue',
    title: '残疾证上传失败',
    content: '多次尝试上传残疾证照片，提示"文件格式不支持"，但我的文件是JPG格式，请协助解决。',
    status: 'processing',
    reply: '您好，我们已排查问题，可能是图片尺寸过大，建议压缩后重试，我们已在系统侧优化上传逻辑。',
    handledBy: '客服张三',
    handledAt: dayjs().subtract(30, 'minute').toISOString(),
    createdAt: dayjs().subtract(3, 'hour').toISOString(),
  },
  {
    id: 'TK20240101003',
    userId: 103,
    userName: '赵伟',
    userPhone: '13700137003',
    type: 'suggestion',
    title: '建议增加语音辅助功能',
    content: '作为视力残疾用户，希望平台能增加屏幕阅读器兼容性，以及语音搜索职位的功能。',
    status: 'closed',
    reply: '感谢您的宝贵建议！我们已将此功能需求纳入产品规划，预计下季度上线无障碍访问优化。',
    handledBy: '客服李四',
    handledAt: dayjs().subtract(2, 'day').toISOString(),
    createdAt: dayjs().subtract(5, 'day').toISOString(),
  },
  {
    id: 'TK20240101004',
    userId: 104,
    userName: '陈静',
    userPhone: '13600136004',
    type: 'complaint',
    title: '企业联系方式无效',
    content: '投递职位后企业给的电话号码无法接通，怀疑是虚假职位。',
    status: 'pending',
    createdAt: dayjs().subtract(5, 'hour').toISOString(),
  },
  {
    id: 'TK20240101005',
    userId: 105,
    userName: '刘洋',
    userPhone: '13500135005',
    type: 'issue',
    title: '简历无法正常保存',
    content: '编辑简历点击保存后页面空白，刷新后内容丢失，已发生三次。',
    status: 'processing',
    handledBy: '技术支持',
    createdAt: dayjs().subtract(8, 'hour').toISOString(),
  },
  {
    id: 'TK20240101006',
    userId: 106,
    userName: '吴丽',
    userPhone: '13400134006',
    type: 'suggestion',
    title: '希望增加合同模板下载',
    content: '平台是否可以提供标准的残疾人劳动合同模板下载，方便企业和求职者使用。',
    status: 'closed',
    reply: '已在政策文档页面添加合同模板下载链接，感谢您的建议。',
    handledBy: '客服王五',
    handledAt: dayjs().subtract(3, 'day').toISOString(),
    createdAt: dayjs().subtract(7, 'day').toISOString(),
  },
  {
    id: 'TK20240101007',
    userId: 107,
    userName: '孙强',
    userPhone: '13300133007',
    type: 'complaint',
    title: '企业未按承诺安排无障碍设施',
    content: '入职后发现企业宣传的无障碍设施并不存在，感觉受到了欺骗。',
    status: 'pending',
    createdAt: dayjs().subtract(12, 'hour').toISOString(),
  },
  {
    id: 'TK20240101008',
    userId: 108,
    userName: '周敏',
    userPhone: '13200132008',
    type: 'issue',
    title: '无法登录账号',
    content: '手机验证码收不到，多次尝试都失败，急需使用平台。',
    status: 'closed',
    reply: '经排查为运营商短信拦截问题，已为您重置验证方式，请尝试语音验证码。',
    handledBy: '技术支持',
    handledAt: dayjs().subtract(1, 'day').toISOString(),
    createdAt: dayjs().subtract(2, 'day').toISOString(),
  },
]

export default function TicketsPage() {
  const [tickets, setTickets] = useState<Ticket[]>(MOCK_TICKETS)
  const [detailTicket, setDetailTicket] = useState<Ticket | null>(null)
  const [handleTicket, setHandleTicket] = useState<Ticket | null>(null)

  const columns: ProColumns<Ticket>[] = [
    {
      title: '工单ID',
      dataIndex: 'id',
      width: 150,
      copyable: true,
    },
    {
      title: '用户',
      dataIndex: 'userName',
      width: 100,
      render: (_, record) => (
        <div>
          <div style={{ fontWeight: 500 }}>{record.userName}</div>
          <Text type="secondary" style={{ fontSize: 12 }}>{record.userPhone}</Text>
        </div>
      ),
    },
    {
      title: '工单标题',
      dataIndex: 'title',
      ellipsis: true,
    },
    {
      title: '工单类型',
      dataIndex: 'type',
      width: 90,
      filters: true,
      valueEnum: {
        complaint: { text: '投诉' },
        suggestion: { text: '建议' },
        issue: { text: '问题' },
      },
      render: (_, record) => {
        const cfg = typeMap[record.type]
        return <Tag color={cfg.color}>{cfg.text}</Tag>
      },
    },
    {
      title: '状态',
      dataIndex: 'status',
      width: 100,
      filters: true,
      valueEnum: {
        pending: { text: '待处理' },
        processing: { text: '处理中' },
        closed: { text: '已关闭' },
      },
      render: (_, record) => {
        const cfg = statusMap[record.status]
        return <Tag color={cfg.color}>{cfg.text}</Tag>
      },
    },
    {
      title: '处理人',
      dataIndex: 'handledBy',
      width: 100,
      search: false,
      render: (val) => val || '-',
    },
    {
      title: '创建时间',
      dataIndex: 'createdAt',
      width: 160,
      search: false,
      render: (val) => dayjs(val as string).format('MM-DD HH:mm'),
      sorter: (a, b) => dayjs(a.createdAt).unix() - dayjs(b.createdAt).unix(),
    },
    {
      title: '操作',
      width: 140,
      search: false,
      render: (_, record) => (
        <Space>
          <Button
            size="small"
            type="link"
            icon={<EyeOutlined />}
            onClick={() => setDetailTicket(record)}
          >
            详情
          </Button>
          {record.status !== 'closed' && (
            <Button
              size="small"
              type="link"
              icon={<EditOutlined />}
              onClick={() => setHandleTicket(record)}
            >
              处理
            </Button>
          )}
        </Space>
      ),
    },
  ]

  const pendingCount = tickets.filter((t) => t.status === 'pending').length

  return (
    <div style={{ padding: 24 }}>
      <ProTable<Ticket>
        rowKey="id"
        headerTitle={
          <Space>
            客服工单
            {pendingCount > 0 && (
              <Tag color="error">{pendingCount} 待处理</Tag>
            )}
          </Space>
        }
        columns={columns}
        dataSource={tickets}
        pagination={{ pageSize: 10, showQuickJumper: true }}
        search={{ labelWidth: 'auto' }}
        options={{ reload: () => setTickets(MOCK_TICKETS), density: true }}
        toolbar={{
          subTitle: <Text type="secondary">共 {tickets.length} 条工单</Text>,
        }}
      />

      {/* Detail Drawer */}
      <Drawer
        title={`工单详情 — ${detailTicket?.id}`}
        open={!!detailTicket}
        onClose={() => setDetailTicket(null)}
        width={520}
      >
        {detailTicket && (
          <>
            <Descriptions column={1} bordered size="small">
              <Descriptions.Item label="工单ID">{detailTicket.id}</Descriptions.Item>
              <Descriptions.Item label="提交用户">
                {detailTicket.userName}（{detailTicket.userPhone}）
              </Descriptions.Item>
              <Descriptions.Item label="工单类型">
                <Tag color={typeMap[detailTicket.type].color}>
                  {typeMap[detailTicket.type].text}
                </Tag>
              </Descriptions.Item>
              <Descriptions.Item label="标题">{detailTicket.title}</Descriptions.Item>
              <Descriptions.Item label="状态">
                <Tag color={statusMap[detailTicket.status].color}>
                  {statusMap[detailTicket.status].text}
                </Tag>
              </Descriptions.Item>
              <Descriptions.Item label="内容">
                <div style={{ whiteSpace: 'pre-wrap', lineHeight: 1.8 }}>
                  {detailTicket.content}
                </div>
              </Descriptions.Item>
              <Descriptions.Item label="创建时间">
                {dayjs(detailTicket.createdAt).format('YYYY-MM-DD HH:mm')}
              </Descriptions.Item>
            </Descriptions>

            {detailTicket.reply && (
              <div
                style={{
                  marginTop: 16,
                  padding: 16,
                  background: '#f6ffed',
                  border: '1px solid #b7eb8f',
                  borderRadius: 6,
                }}
              >
                <div style={{ fontWeight: 500, marginBottom: 8, color: '#52c41a' }}>
                  客服回复
                </div>
                <div style={{ lineHeight: 1.8 }}>{detailTicket.reply}</div>
                {detailTicket.handledBy && (
                  <div style={{ marginTop: 8, fontSize: 12, color: '#999' }}>
                    {detailTicket.handledBy} · {detailTicket.handledAt && dayjs(detailTicket.handledAt).format('YYYY-MM-DD HH:mm')}
                  </div>
                )}
              </div>
            )}

            {detailTicket.status !== 'closed' && (
              <div style={{ marginTop: 16 }}>
                <Button
                  type="primary"
                  icon={<EditOutlined />}
                  onClick={() => { setDetailTicket(null); setHandleTicket(detailTicket) }}
                >
                  处理工单
                </Button>
              </div>
            )}
          </>
        )}
      </Drawer>

      {/* Handle Modal */}
      <ModalForm
        title={`处理工单 — ${handleTicket?.id}`}
        open={!!handleTicket}
        onOpenChange={(open) => { if (!open) setHandleTicket(null) }}
        onFinish={async (values) => {
          if (!handleTicket) return false
          setTickets((prev) =>
            prev.map((t) =>
              t.id === handleTicket.id
                ? {
                    ...t,
                    status: values.status as TicketStatus,
                    reply: values.reply,
                    handledBy: '当前管理员',
                    handledAt: new Date().toISOString(),
                  }
                : t
            )
          )
          message.success('工单已处理')
          return true
        }}
        initialValues={{ status: 'processing' }}
        modalProps={{ destroyOnClose: true, width: 560 }}
      >
        {handleTicket && (
          <div
            style={{
              padding: '12px 16px',
              background: '#fafafa',
              borderRadius: 6,
              marginBottom: 16,
              border: '1px solid #f0f0f0',
            }}
          >
            <div style={{ fontWeight: 500, marginBottom: 4 }}>{handleTicket.title}</div>
            <div style={{ fontSize: 13, color: '#666', lineHeight: 1.7 }}>{handleTicket.content}</div>
          </div>
        )}
        <ProFormSelect
          name="status"
          label="处理结果"
          rules={[{ required: true }]}
          options={[
            { label: '处理中（跟进）', value: 'processing' },
            { label: '已关闭（完成）', value: 'closed' },
          ]}
        />
        <ProFormTextArea
          name="reply"
          label="回复内容"
          rules={[{ required: true, message: '请输入回复内容' }]}
          placeholder="请填写对用户的回复说明..."
          fieldProps={{ rows: 5 }}
        />
      </ModalForm>
    </div>
  )
}
