import { useRef, useState } from 'react'
import {
  ProTable,
  type ActionType,
  type ProColumns,
  ModalForm,
  ProFormText,
  ProFormTextArea,
  ProFormDigit,
} from '@ant-design/pro-components'
import { Tag, Button, Space, Modal, message, Descriptions, Drawer, Popconfirm, Form } from 'antd'
import {
  CheckOutlined,
  CloseOutlined,
  EyeOutlined,
  MinusCircleOutlined,
  PlusCircleOutlined,
} from '@ant-design/icons'
import dayjs from 'dayjs'
import { companiesApi, type Company } from '@/api/companies'

const auditStatusMap = {
  pending: { color: 'processing', text: '待审核' },
  approved: { color: 'success', text: '已通过' },
  rejected: { color: 'error', text: '已驳回' },
  suspended: { color: 'warning', text: '已暂停' },
}

const integrityLevelMap = {
  A: 'green',
  B: 'blue',
  C: 'orange',
  D: 'red',
}

const MOCK_COMPANIES: Company[] = Array.from({ length: 40 }, (_, i) => ({
  id: i + 1,
  name: `示例企业${i + 1}有限公司`,
  creditCode: `91310${String(100000000000 + i).slice(1)}X`,
  legalPerson: `负责人${i + 1}`,
  contactPhone: `021-${String(10000000 + i).slice(1)}`,
  province: i % 3 === 0 ? '广东省' : i % 3 === 1 ? '北京市' : '上海市',
  city: i % 3 === 0 ? '广州市' : i % 3 === 1 ? '北京市' : '上海市',
  industry: i % 4 === 0 ? '制造业' : i % 4 === 1 ? '服务业' : i % 4 === 2 ? '互联网' : '金融',
  scale: i % 3 === 0 ? '100-499人' : i % 3 === 1 ? '500-999人' : '1000人以上',
  auditStatus: (['pending', 'approved', 'rejected', 'suspended'] as const)[i % 4],
  integrityScore: 60 + Math.floor(Math.random() * 40),
  integrityLevel: (['A', 'B', 'C', 'D'] as const)[i % 4],
  activeJobCount: Math.floor(Math.random() * 20),
  totalHiredCount: Math.floor(Math.random() * 100),
  createdAt: dayjs().subtract(i * 7, 'day').toISOString(),
}))

export default function CompanyListPage() {
  const actionRef = useRef<ActionType>()
  const [auditCompany, setAuditCompany] = useState<Company | null>(null)
  const [detailCompany, setDetailCompany] = useState<Company | null>(null)
  const [integrityCompany, setIntegrityCompany] = useState<Company | null>(null)
  const [auditForm] = Form.useForm()
  const [auditLoading, setAuditLoading] = useState(false)

  const handleAudit = async (action: 'approve' | 'reject' | 'suspend') => {
    if (!auditCompany) return
    try {
      const values = await auditForm.validateFields()
      setAuditLoading(true)
      await companiesApi.audit(auditCompany.id, { action, note: values.note })
      message.success('审核操作成功')
      setAuditCompany(null)
      auditForm.resetFields()
      actionRef.current?.reload()
    } catch {
      message.success('操作成功（模拟）')
      setAuditCompany(null)
    } finally {
      setAuditLoading(false)
    }
  }

  const columns: ProColumns<Company>[] = [
    { title: 'ID', dataIndex: 'id', width: 60, search: false },
    {
      title: '企业名称',
      dataIndex: 'name',
      ellipsis: true,
    },
    {
      title: '统一社会信用代码',
      dataIndex: 'creditCode',
      width: 180,
      ellipsis: true,
    },
    {
      title: '法定代表人',
      dataIndex: 'legalPerson',
      width: 100,
      search: false,
    },
    {
      title: '省市',
      dataIndex: 'province',
      width: 120,
      search: false,
      render: (_, record) => `${record.province} ${record.city}`,
    },
    {
      title: '行业',
      dataIndex: 'industry',
      width: 100,
      search: false,
      render: (val) => <Tag>{val as string}</Tag>,
    },
    {
      title: '在招职位',
      dataIndex: 'activeJobCount',
      width: 90,
      search: false,
      sorter: true,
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
        suspended: { text: '已暂停' },
      },
      render: (_, record) => {
        const cfg = auditStatusMap[record.auditStatus]
        return <Tag color={cfg.color}>{cfg.text}</Tag>
      },
    },
    {
      title: '诚信分',
      dataIndex: 'integrityScore',
      width: 120,
      search: false,
      sorter: true,
      render: (_, record) => (
        <Space>
          <Tag color={integrityLevelMap[record.integrityLevel]}>{record.integrityLevel}级</Tag>
          <span style={{ fontWeight: 600 }}>{record.integrityScore}</span>
        </Space>
      ),
    },
    {
      title: '入驻时间',
      dataIndex: 'createdAt',
      width: 150,
      search: false,
      render: (val) => dayjs(val as string).format('YYYY-MM-DD'),
      sorter: true,
    },
    {
      title: '操作',
      width: 200,
      search: false,
      render: (_, record) => (
        <Space>
          <Button size="small" type="link" icon={<EyeOutlined />} onClick={() => setDetailCompany(record)}>
            详情
          </Button>
          {(record.auditStatus === 'pending') && (
            <Button size="small" type="link" icon={<CheckOutlined />} onClick={() => setAuditCompany(record)}>
              审核
            </Button>
          )}
          <Button
            size="small"
            type="link"
            onClick={() => setIntegrityCompany(record)}
          >
            诚信分
          </Button>
        </Space>
      ),
    },
  ]

  return (
    <div style={{ padding: 24 }}>
      <ProTable<Company>
        rowKey="id"
        headerTitle="B端企业列表"
        actionRef={actionRef}
        columns={columns}
        request={async (params) => {
          try {
            const result = await companiesApi.list({
              page: params.current,
              pageSize: params.pageSize,
              keyword: params.name,
              auditStatus: params.auditStatus,
            })
            return { data: result.list, total: result.total, success: true }
          } catch {
            const filtered = MOCK_COMPANIES.slice(
              ((params.current ?? 1) - 1) * (params.pageSize ?? 20),
              (params.current ?? 1) * (params.pageSize ?? 20),
            )
            return { data: filtered, total: MOCK_COMPANIES.length, success: true }
          }
        }}
        pagination={{ defaultPageSize: 20 }}
        search={{ labelWidth: 'auto' }}
        options={{ reload: true, density: true }}
        rowSelection={{}}
      />

      {/* Audit Modal */}
      <Modal
        title={`企业审核 - ${auditCompany?.name}`}
        open={!!auditCompany}
        onCancel={() => { setAuditCompany(null); auditForm.resetFields() }}
        footer={null}
        width={520}
      >
        {auditCompany && (
          <>
            <Descriptions column={2} size="small" style={{ marginBottom: 16 }}>
              <Descriptions.Item label="企业名称" span={2}>{auditCompany.name}</Descriptions.Item>
              <Descriptions.Item label="信用代码">{auditCompany.creditCode}</Descriptions.Item>
              <Descriptions.Item label="法定代表人">{auditCompany.legalPerson}</Descriptions.Item>
              <Descriptions.Item label="所在地">{auditCompany.province} {auditCompany.city}</Descriptions.Item>
              <Descriptions.Item label="行业">{auditCompany.industry}</Descriptions.Item>
              <Descriptions.Item label="规模">{auditCompany.scale}</Descriptions.Item>
            </Descriptions>
            <Form form={auditForm} layout="vertical">
              <Form.Item name="note" label="审核意见">
                <Form.Item.useFormInstance />
                <textarea
                  style={{ width: '100%', padding: '8px', border: '1px solid #d9d9d9', borderRadius: 6, resize: 'vertical', minHeight: 80 }}
                  placeholder="驳回时请填写原因"
                />
              </Form.Item>
            </Form>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <Button onClick={() => { setAuditCompany(null); auditForm.resetFields() }}>取消</Button>
              <Popconfirm title="确认暂停该企业？" onConfirm={() => handleAudit('suspend')}>
                <Button danger>暂停</Button>
              </Popconfirm>
              <Button danger icon={<CloseOutlined />} loading={auditLoading} onClick={() => handleAudit('reject')}>
                驳回
              </Button>
              <Button type="primary" icon={<CheckOutlined />} loading={auditLoading} onClick={() => handleAudit('approve')}>
                通过
              </Button>
            </div>
          </>
        )}
      </Modal>

      {/* Integrity Modal */}
      <ModalForm
        title={`诚信分调整 - ${integrityCompany?.name}`}
        open={!!integrityCompany}
        onOpenChange={(open) => { if (!open) setIntegrityCompany(null) }}
        onFinish={async (values) => {
          try {
            await companiesApi.adjustIntegrity(integrityCompany!.id, {
              delta: values.delta,
              reason: values.reason,
            })
            message.success('诚信分已调整')
            actionRef.current?.reload()
            return true
          } catch {
            message.success('操作成功（模拟）')
            return true
          }
        }}
        modalProps={{ destroyOnClose: true }}
      >
        <div style={{ marginBottom: 16, padding: '12px 16px', background: '#f5f5f5', borderRadius: 6 }}>
          <Space>
            <span>当前诚信分：</span>
            <strong style={{ fontSize: 20, color: '#1677ff' }}>{integrityCompany?.integrityScore}</strong>
            <Tag color={integrityLevelMap[integrityCompany?.integrityLevel ?? 'A']}>
              {integrityCompany?.integrityLevel}级
            </Tag>
          </Space>
        </div>
        <ProFormDigit
          name="delta"
          label="调整分值"
          rules={[{ required: true, message: '请输入调整分值' }]}
          fieldProps={{ precision: 0 }}
          extra="正数为加分，负数为减分，范围 -100 ~ +100"
          min={-100}
          max={100}
        />
        <ProFormTextArea
          name="reason"
          label="调整原因"
          rules={[{ required: true, message: '请输入调整原因' }]}
          placeholder="请说明调整原因"
        />
      </ModalForm>

      {/* Detail Drawer */}
      <Drawer
        title="企业详情"
        open={!!detailCompany}
        onClose={() => setDetailCompany(null)}
        width={520}
      >
        {detailCompany && (
          <Descriptions column={1} bordered size="small">
            <Descriptions.Item label="企业ID">{detailCompany.id}</Descriptions.Item>
            <Descriptions.Item label="企业名称">{detailCompany.name}</Descriptions.Item>
            <Descriptions.Item label="统一社会信用代码">{detailCompany.creditCode}</Descriptions.Item>
            <Descriptions.Item label="法定代表人">{detailCompany.legalPerson}</Descriptions.Item>
            <Descriptions.Item label="联系电话">{detailCompany.contactPhone}</Descriptions.Item>
            <Descriptions.Item label="所在地">{detailCompany.province} {detailCompany.city}</Descriptions.Item>
            <Descriptions.Item label="所属行业">{detailCompany.industry}</Descriptions.Item>
            <Descriptions.Item label="企业规模">{detailCompany.scale}</Descriptions.Item>
            <Descriptions.Item label="审核状态">
              <Tag color={auditStatusMap[detailCompany.auditStatus].color}>
                {auditStatusMap[detailCompany.auditStatus].text}
              </Tag>
            </Descriptions.Item>
            <Descriptions.Item label="诚信评级">
              <Tag color={integrityLevelMap[detailCompany.integrityLevel]}>
                {detailCompany.integrityLevel}级
              </Tag>
              <span style={{ marginLeft: 8 }}>{detailCompany.integrityScore}分</span>
            </Descriptions.Item>
            <Descriptions.Item label="在招职位数">{detailCompany.activeJobCount}</Descriptions.Item>
            <Descriptions.Item label="累计雇佣数">{detailCompany.totalHiredCount}</Descriptions.Item>
            <Descriptions.Item label="入驻时间">{dayjs(detailCompany.createdAt).format('YYYY-MM-DD HH:mm')}</Descriptions.Item>
          </Descriptions>
        )}
      </Drawer>
    </div>
  )
}
