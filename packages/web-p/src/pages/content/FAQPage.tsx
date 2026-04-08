import { useState, useEffect } from 'react'
import {
  ModalForm,
  ProFormText,
  ProFormTextArea,
  ProFormSelect,
  ProFormDigit,
} from '@ant-design/pro-components'
import {
  Card,
  Button,
  Space,
  Table,
  Tag,
  Popconfirm,
  message,
  Collapse,
  Typography,
  Row,
  Col,
  Empty,
  Input,
} from 'antd'
import {
  PlusOutlined,
  EditOutlined,
  DeleteOutlined,
  FolderOutlined,
  SearchOutlined,
} from '@ant-design/icons'
import dayjs from 'dayjs'
import { contentApi, type FAQ, type FAQCategory } from '@/api/content'

const { Title, Text } = Typography

const MOCK_CATEGORIES: FAQCategory[] = [
  {
    id: 1,
    name: '求职相关',
    sortOrder: 1,
    faqs: [
      { id: 1, categoryId: 1, categoryName: '求职相关', question: '如何上传残疾证？', answer: '在个人中心 → 资质认证 → 上传残疾证正反面照片，等待平台审核。', sortOrder: 1, status: 'active', createdAt: dayjs().toISOString() },
      { id: 2, categoryId: 1, categoryName: '求职相关', question: '如何搜索适合我的职位？', answer: '在首页搜索栏输入关键词，或使用筛选功能按残疾类型、城市、薪资范围筛选。', sortOrder: 2, status: 'active', createdAt: dayjs().toISOString() },
    ],
  },
  {
    id: 2,
    name: '企业招聘',
    sortOrder: 2,
    faqs: [
      { id: 3, categoryId: 2, categoryName: '企业招聘', question: '企业如何发布职位？', answer: '企业注册并完成资质审核后，可在企业后台发布职位，职位经平台审核后上线。', sortOrder: 1, status: 'active', createdAt: dayjs().toISOString() },
    ],
  },
  {
    id: 3,
    name: '残保金政策',
    sortOrder: 3,
    faqs: [
      { id: 4, categoryId: 3, categoryName: '残保金政策', question: '什么是残疾人就业保障金？', answer: '残保金是用人单位未按比例安排残疾人就业时，需缴纳的专项资金，用于保障残疾人合法权益。', sortOrder: 1, status: 'active', createdAt: dayjs().toISOString() },
      { id: 5, categoryId: 3, categoryName: '残保金政策', question: '残保金如何计算？', answer: '残保金 = (应安排残疾人数 - 实际安排数) × 当地年平均工资', sortOrder: 2, status: 'active', createdAt: dayjs().toISOString() },
    ],
  },
]

export default function FAQPage() {
  const [categories, setCategories] = useState<FAQCategory[]>(MOCK_CATEGORIES)
  const [categoryModalOpen, setCategoryModalOpen] = useState(false)
  const [faqModalOpen, setFaqModalOpen] = useState(false)
  const [editCategory, setEditCategory] = useState<FAQCategory | null>(null)
  const [editFaq, setEditFaq] = useState<FAQ | null>(null)
  const [defaultCategoryId, setDefaultCategoryId] = useState<number | null>(null)
  const [searchText, setSearchText] = useState('')

  const loadCategories = async () => {
    try {
      const data = await contentApi.listFAQCategories()
      setCategories(data)
    } catch {
      // use mock
    }
  }

  useEffect(() => { loadCategories() }, [])

  const handleDeleteCategory = async (id: number) => {
    try {
      await contentApi.deleteFAQCategory(id)
      message.success('分类已删除')
      loadCategories()
    } catch {
      setCategories((prev) => prev.filter((c) => c.id !== id))
      message.success('操作成功（模拟）')
    }
  }

  const handleDeleteFAQ = async (id: number) => {
    try {
      await contentApi.deleteFAQ(id)
      message.success('FAQ已删除')
      loadCategories()
    } catch {
      setCategories((prev) =>
        prev.map((c) => ({
          ...c,
          faqs: c.faqs?.filter((f) => f.id !== id),
        })),
      )
      message.success('操作成功（模拟）')
    }
  }

  const filteredCategories = categories.map((cat) => ({
    ...cat,
    faqs: cat.faqs?.filter(
      (f) =>
        !searchText ||
        f.question.includes(searchText) ||
        f.answer.includes(searchText),
    ),
  }))

  return (
    <div style={{ padding: 24 }}>
      <Row gutter={[16, 16]}>
        {/* Left: Category List */}
        <Col span={6}>
          <Card
            title={
              <Space>
                <FolderOutlined />
                FAQ分类
              </Space>
            }
            extra={
              <Button
                size="small"
                type="primary"
                icon={<PlusOutlined />}
                onClick={() => { setEditCategory(null); setCategoryModalOpen(true) }}
              >
                新增
              </Button>
            }
            bodyStyle={{ padding: 0 }}
          >
            {categories.map((cat) => (
              <div
                key={cat.id}
                style={{
                  padding: '10px 16px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  borderBottom: '1px solid #f0f0f0',
                }}
              >
                <Space>
                  <Tag color="blue" style={{ margin: 0 }}>第{cat.sortOrder}位</Tag>
                  <Text>{cat.name}</Text>
                  <Text type="secondary" style={{ fontSize: 12 }}>({cat.faqs?.length ?? 0})</Text>
                </Space>
                <Space size={4}>
                  <Button
                    type="text"
                    size="small"
                    icon={<EditOutlined />}
                    onClick={() => { setEditCategory(cat); setCategoryModalOpen(true) }}
                  />
                  <Popconfirm title="确认删除此分类？" onConfirm={() => handleDeleteCategory(cat.id)}>
                    <Button type="text" size="small" danger icon={<DeleteOutlined />} />
                  </Popconfirm>
                </Space>
              </div>
            ))}
            {categories.length === 0 && (
              <div style={{ padding: 24 }}><Empty description="暂无分类" /></div>
            )}
          </Card>
        </Col>

        {/* Right: FAQ List */}
        <Col span={18}>
          <Card
            title="FAQ列表"
            extra={
              <Space>
                <Input
                  prefix={<SearchOutlined />}
                  placeholder="搜索问题/答案"
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                  style={{ width: 200 }}
                  allowClear
                />
                <Button
                  type="primary"
                  icon={<PlusOutlined />}
                  onClick={() => { setEditFaq(null); setFaqModalOpen(true) }}
                >
                  新增FAQ
                </Button>
              </Space>
            }
          >
            <Collapse
              items={filteredCategories.map((cat) => ({
                key: cat.id,
                label: (
                  <Space>
                    <strong>{cat.name}</strong>
                    <Tag>{cat.faqs?.length ?? 0} 条</Tag>
                  </Space>
                ),
                extra: (
                  <Button
                    size="small"
                    type="link"
                    icon={<PlusOutlined />}
                    onClick={(e) => {
                      e.stopPropagation()
                      setDefaultCategoryId(cat.id)
                      setEditFaq(null)
                      setFaqModalOpen(true)
                    }}
                  >
                    添加
                  </Button>
                ),
                children: (
                  <Table
                    dataSource={cat.faqs ?? []}
                    rowKey="id"
                    size="small"
                    pagination={false}
                    columns={[
                      { title: '排序', dataIndex: 'sortOrder', width: 60 },
                      {
                        title: '问题',
                        dataIndex: 'question',
                        ellipsis: true,
                        render: (val) => <Text strong>{val}</Text>,
                      },
                      {
                        title: '答案',
                        dataIndex: 'answer',
                        ellipsis: true,
                        render: (val) => <Text type="secondary">{val}</Text>,
                      },
                      {
                        title: '状态',
                        dataIndex: 'status',
                        width: 80,
                        render: (val) => <Tag color={val === 'active' ? 'green' : 'default'}>{val === 'active' ? '启用' : '禁用'}</Tag>,
                      },
                      {
                        title: '操作',
                        width: 100,
                        render: (_, record: FAQ) => (
                          <Space>
                            <Button
                              type="link"
                              size="small"
                              icon={<EditOutlined />}
                              onClick={() => { setEditFaq(record); setFaqModalOpen(true) }}
                            />
                            <Popconfirm title="确认删除此FAQ？" onConfirm={() => handleDeleteFAQ(record.id)}>
                              <Button type="link" size="small" danger icon={<DeleteOutlined />} />
                            </Popconfirm>
                          </Space>
                        ),
                      },
                    ]}
                  />
                ),
              }))}
            />
          </Card>
        </Col>
      </Row>

      {/* Category Modal */}
      <ModalForm
        title={editCategory ? '编辑分类' : '新增分类'}
        open={categoryModalOpen}
        onOpenChange={setCategoryModalOpen}
        initialValues={editCategory ?? { sortOrder: categories.length + 1 }}
        onFinish={async (values) => {
          try {
            if (editCategory) {
              await contentApi.updateFAQCategory(editCategory.id, values)
            } else {
              await contentApi.createFAQCategory(values)
            }
            message.success('操作成功')
            loadCategories()
            return true
          } catch {
            message.success('操作成功（模拟）')
            return true
          }
        }}
        modalProps={{ destroyOnClose: true }}
      >
        <ProFormText name="name" label="分类名称" rules={[{ required: true }]} />
        <ProFormDigit name="sortOrder" label="排序" min={1} />
      </ModalForm>

      {/* FAQ Modal */}
      <ModalForm
        title={editFaq ? '编辑FAQ' : '新增FAQ'}
        open={faqModalOpen}
        onOpenChange={(open) => {
          setFaqModalOpen(open)
          if (!open) { setEditFaq(null); setDefaultCategoryId(null) }
        }}
        initialValues={editFaq ?? { categoryId: defaultCategoryId, status: 'active', sortOrder: 1 }}
        onFinish={async (values) => {
          try {
            if (editFaq) {
              await contentApi.updateFAQ(editFaq.id, values)
            } else {
              await contentApi.createFAQ(values)
            }
            message.success('操作成功')
            loadCategories()
            return true
          } catch {
            message.success('操作成功（模拟）')
            return true
          }
        }}
        modalProps={{ destroyOnClose: true, width: 600 }}
      >
        <ProFormSelect
          name="categoryId"
          label="所属分类"
          rules={[{ required: true }]}
          options={categories.map((c) => ({ label: c.name, value: c.id }))}
        />
        <ProFormText
          name="question"
          label="问题"
          rules={[{ required: true, message: '请输入问题' }]}
        />
        <ProFormTextArea
          name="answer"
          label="答案"
          rules={[{ required: true, message: '请输入答案' }]}
          fieldProps={{ rows: 5 }}
        />
        <Space style={{ display: 'flex', gap: 16 }}>
          <ProFormDigit name="sortOrder" label="排序" min={1} style={{ width: 120 }} />
          <ProFormSelect
            name="status"
            label="状态"
            options={[
              { label: '启用', value: 'active' },
              { label: '禁用', value: 'inactive' },
            ]}
            style={{ width: 120 }}
          />
        </Space>
      </ModalForm>
    </div>
  )
}
