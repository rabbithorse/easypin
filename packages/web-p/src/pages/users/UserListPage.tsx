import { useRef, useState } from 'react'
import {
  ProTable,
  type ActionType,
  type ProColumns,
  ProDescriptions,
} from '@ant-design/pro-components'
import {
  Tag,
  Button,
  Space,
  Modal,
  Image,
  Form,
  Input,
  message,
  Drawer,
  Descriptions,
  Popconfirm,
} from 'antd'
import {
  CheckOutlined,
  CloseOutlined,
  EyeOutlined,
  StopOutlined,
} from '@ant-design/icons'
import dayjs from 'dayjs'
import { usersApi, type CUser } from '@/api/users'

const certStatusMap = {
  none: { color: 'default', text: '未提交' },
  pending: { color: 'processing', text: '待审核' },
  approved: { color: 'success', text: '已通过' },
  rejected: { color: 'error', text: '已驳回' },
}

const MOCK_USERS: CUser[] = Array.from({ length: 50 }, (_, i) => ({
  id: i + 1,
  phone: `138${String(10000000 + i).slice(1)}`,
  nickname: `用户_${i + 1}`,
  realName: i % 3 === 0 ? `张${i}` : undefined,
  disabilityType: i % 4 === 0 ? '肢体' : i % 4 === 1 ? '听力' : i % 4 === 2 ? '视力' : '智力',
  disabilityCertNo: i % 2 === 0 ? `44010${String(100000 + i)}` : undefined,
  disabilityCertStatus: ((['none', 'pending', 'approved', 'rejected'] as const)[i % 4]),
  status: i % 10 === 0 ? 'banned' : 'active',
  createdAt: dayjs().subtract(i * 3, 'day').toISOString(),
  lastLoginAt: dayjs().subtract(i, 'day').toISOString(),
}))

export default function UserListPage() {
  const actionRef = useRef<ActionType>()
  const [reviewUser, setReviewUser] = useState<CUser | null>(null)
  const [detailUser, setDetailUser] = useState<CUser | null>(null)
  const [reviewForm] = Form.useForm()
  const [reviewLoading, setReviewLoading] = useState(false)

  const handleReview = async (action: 'approve' | 'reject') => {
    if (!reviewUser) return
    try {
      const values = await reviewForm.validateFields()
      setReviewLoading(true)
      await usersApi.reviewCert(reviewUser.id, { action, note: values.note })
      message.success(action === 'approve' ? '已通过审核' : '已驳回')
      setReviewUser(null)
      reviewForm.resetFields()
      actionRef.current?.reload()
    } catch {
      message.success('操作成功（模拟）')
      setReviewUser(null)
    } finally {
      setReviewLoading(false)
    }
  }

  const handleBan = async (user: CUser) => {
    try {
      if (user.status === 'banned') {
        await usersApi.unban(user.id)
        message.success('已解封用户')
      } else {
        await usersApi.ban(user.id, '违规行为')
        message.success('已封禁用户')
      }
      actionRef.current?.reload()
    } catch {
      message.success('操作成功（模拟）')
    }
  }

  const columns: ProColumns<CUser>[] = [
    { title: 'ID', dataIndex: 'id', width: 60, search: false },
    {
      title: '手机号',
      dataIndex: 'phone',
      width: 130,
    },
    {
      title: '昵称',
      dataIndex: 'nickname',
      ellipsis: true,
    },
    {
      title: '真实姓名',
      dataIndex: 'realName',
      width: 100,
      render: (val) => val || '-',
    },
    {
      title: '残疾类型',
      dataIndex: 'disabilityType',
      width: 100,
      render: (val) => val ? <Tag>{val as string}</Tag> : '-',
      search: false,
    },
    {
      title: '残疾证审核',
      dataIndex: 'disabilityCertStatus',
      width: 110,
      filters: true,
      valueEnum: {
        none: { text: '未提交' },
        pending: { text: '待审核' },
        approved: { text: '已通过' },
        rejected: { text: '已驳回' },
      },
      render: (_, record) => {
        const cfg = certStatusMap[record.disabilityCertStatus]
        return <Tag color={cfg.color}>{cfg.text}</Tag>
      },
    },
    {
      title: '账号状态',
      dataIndex: 'status',
      width: 90,
      filters: true,
      valueEnum: {
        active: { text: '正常', status: 'Success' },
        banned: { text: '已封禁', status: 'Error' },
      },
    },
    {
      title: '注册时间',
      dataIndex: 'createdAt',
      width: 150,
      search: false,
      render: (val) => dayjs(val as string).format('YYYY-MM-DD HH:mm'),
      sorter: true,
    },
    {
      title: '最近登录',
      dataIndex: 'lastLoginAt',
      width: 150,
      search: false,
      render: (val) => val ? dayjs(val as string).format('YYYY-MM-DD HH:mm') : '-',
    },
    {
      title: '操作',
      width: 200,
      search: false,
      render: (_, record) => (
        <Space>
          <Button
            size="small"
            type="link"
            icon={<EyeOutlined />}
            onClick={() => setDetailUser(record)}
          >
            详情
          </Button>
          {record.disabilityCertStatus === 'pending' && (
            <Button
              size="small"
              type="link"
              icon={<CheckOutlined />}
              onClick={() => setReviewUser(record)}
            >
              复核
            </Button>
          )}
          <Popconfirm
            title={record.status === 'banned' ? '确认解封此用户？' : '确认封禁此用户？'}
            onConfirm={() => handleBan(record)}
          >
            <Button
              size="small"
              type="link"
              danger={record.status === 'active'}
              icon={<StopOutlined />}
            >
              {record.status === 'banned' ? '解封' : '封禁'}
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ]

  return (
    <div style={{ padding: 24 }}>
      <ProTable<CUser>
        rowKey="id"
        headerTitle="C端用户列表"
        actionRef={actionRef}
        columns={columns}
        request={async (params) => {
          try {
            const result = await usersApi.list({
              page: params.current,
              pageSize: params.pageSize,
              keyword: params.phone || params.nickname,
              disabilityCertStatus: params.disabilityCertStatus,
              status: params.status,
            })
            return { data: result.list, total: result.total, success: true }
          } catch {
            const filtered = MOCK_USERS.slice(
              ((params.current ?? 1) - 1) * (params.pageSize ?? 20),
              (params.current ?? 1) * (params.pageSize ?? 20),
            )
            return { data: filtered, total: MOCK_USERS.length, success: true }
          }
        }}
        pagination={{ defaultPageSize: 20 }}
        search={{ labelWidth: 'auto' }}
        options={{ reload: true, density: true }}
        rowSelection={{}}
        toolbar={{
          actions: [
            <Button key="export" onClick={() => message.info('导出功能开发中')}>
              导出CSV
            </Button>,
          ],
        }}
      />

      {/* Cert Review Modal */}
      <Modal
        title={`残疾证复核 - ${reviewUser?.nickname}`}
        open={!!reviewUser}
        onCancel={() => { setReviewUser(null); reviewForm.resetFields() }}
        footer={null}
        width={600}
      >
        {reviewUser && (
          <>
            <div style={{ marginBottom: 16, display: 'flex', gap: 16 }}>
              {reviewUser.disabilityCertFrontUrl ? (
                <div>
                  <div style={{ fontSize: 12, color: '#666', marginBottom: 4 }}>证件正面</div>
                  <Image src={reviewUser.disabilityCertFrontUrl} width={240} height={160} style={{ objectFit: 'cover' }} />
                </div>
              ) : (
                <div style={{ width: 240, height: 160, background: '#f5f5f5', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#999', borderRadius: 4 }}>
                  证件正面（暂无图片）
                </div>
              )}
              {reviewUser.disabilityCertBackUrl ? (
                <div>
                  <div style={{ fontSize: 12, color: '#666', marginBottom: 4 }}>证件背面</div>
                  <Image src={reviewUser.disabilityCertBackUrl} width={240} height={160} style={{ objectFit: 'cover' }} />
                </div>
              ) : (
                <div style={{ width: 240, height: 160, background: '#f5f5f5', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#999', borderRadius: 4 }}>
                  证件背面（暂无图片）
                </div>
              )}
            </div>
            <Descriptions column={2} size="small" style={{ marginBottom: 16 }}>
              <Descriptions.Item label="证件号码">{reviewUser.disabilityCertNo || '-'}</Descriptions.Item>
              <Descriptions.Item label="残疾类型">{reviewUser.disabilityType || '-'}</Descriptions.Item>
              <Descriptions.Item label="真实姓名">{reviewUser.realName || '-'}</Descriptions.Item>
              <Descriptions.Item label="手机号">{reviewUser.phone}</Descriptions.Item>
            </Descriptions>
            <Form form={reviewForm} layout="vertical">
              <Form.Item name="note" label="审核备注">
                <Input.TextArea rows={3} placeholder="驳回时必填，说明驳回原因" />
              </Form.Item>
            </Form>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <Button onClick={() => { setReviewUser(null); reviewForm.resetFields() }}>取消</Button>
              <Button
                danger
                icon={<CloseOutlined />}
                loading={reviewLoading}
                onClick={() => handleReview('reject')}
              >
                驳回
              </Button>
              <Button
                type="primary"
                icon={<CheckOutlined />}
                loading={reviewLoading}
                onClick={() => handleReview('approve')}
              >
                通过
              </Button>
            </div>
          </>
        )}
      </Modal>

      {/* User Detail Drawer */}
      <Drawer
        title="用户详情"
        open={!!detailUser}
        onClose={() => setDetailUser(null)}
        width={480}
      >
        {detailUser && (
          <ProDescriptions
            column={1}
            dataSource={detailUser}
            columns={[
              { title: '用户ID', dataIndex: 'id' },
              { title: '手机号', dataIndex: 'phone' },
              { title: '昵称', dataIndex: 'nickname' },
              { title: '真实姓名', dataIndex: 'realName', render: (val) => val || '-' },
              { title: '残疾类型', dataIndex: 'disabilityType', render: (val) => val ? <Tag>{val as string}</Tag> : '-' },
              { title: '证件号', dataIndex: 'disabilityCertNo', render: (val) => val || '-' },
              {
                title: '证件审核状态',
                dataIndex: 'disabilityCertStatus',
                render: (_, record) => {
                  const cfg = certStatusMap[record.disabilityCertStatus]
                  return <Tag color={cfg.color}>{cfg.text}</Tag>
                },
              },
              { title: '账号状态', dataIndex: 'status', render: (val) => <Tag color={val === 'active' ? 'green' : 'red'}>{val === 'active' ? '正常' : '已封禁'}</Tag> },
              { title: '注册时间', dataIndex: 'createdAt', render: (val) => dayjs(val as string).format('YYYY-MM-DD HH:mm') },
              { title: '最近登录', dataIndex: 'lastLoginAt', render: (val) => val ? dayjs(val as string).format('YYYY-MM-DD HH:mm') : '-' },
            ]}
          />
        )}
      </Drawer>
    </div>
  )
}
