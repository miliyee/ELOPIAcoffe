import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  FlatList,
  Modal,
  TextInput,
  Dimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useMenuStore } from '../store/menuStore';
import { useOrderStore } from '../store/orderStore';

const { width } = Dimensions.get('window');

export const MenuScreen: React.FC = () => {
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [quantity, setQuantity] = useState('1');
  const categories = useMenuStore((state) => state.categories);
  const getItemsByCategory = useMenuStore((state) => state.getItemsByCategory);
  const createOrder = useOrderStore((state) => state.createOrder);

  const handleAddToCart = () => {
    if (selectedItem && quantity) {
      const items = [
        {
          id: `item-${Date.now()}`,
          menuItemId: selectedItem.id,
          name: selectedItem.name,
          quantity: parseInt(quantity) || 1,
          price: selectedItem.price,
        },
      ];
      createOrder('table-1', items);
      setSelectedItem(null);
      setQuantity('1');
    }
  };

  if (!selectedCategory) {
    return (
      <View style={styles.container}>
        {/* Header */}
        <LinearGradient colors={['#1e3c72', '#2a5298']} style={styles.header}>
          <Text style={styles.headerTitle}>🍽️ Menu</Text>
          <Text style={styles.headerSubtitle}>Browse & Order</Text>
        </LinearGradient>

        {/* Categories */}
        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          {categories.map((category) => (
            <TouchableOpacity
              key={category.id}
              style={styles.categoryCard}
              onPress={() => setSelectedCategory(category.id)}
            >
              <LinearGradient
                colors={['#3b82f6', '#1e40af']}
                style={styles.categoryGradient}
              >
                <Text style={styles.categoryName}>{category.name}</Text>
                <Text style={styles.categoryItems}>
                  {category.items.length} items
                </Text>
              </LinearGradient>
            </TouchableOpacity>
          ))}
          <View style={{ height: 20 }} />
        </ScrollView>
      </View>
    );
  }

  const category = categories.find((c) => c.id === selectedCategory);
  const items = category?.items || [];

  return (
    <View style={styles.container}>
      {/* Header */}
      <LinearGradient colors={['#1e3c72', '#2a5298']} style={styles.header}>
        <TouchableOpacity
          onPress={() => setSelectedCategory(null)}
          style={styles.backButton}
        >
          <Text style={styles.backButtonText}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{category?.name}</Text>
      </LinearGradient>

      {/* Items */}
      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {items.map((item) => (
          <TouchableOpacity
            key={item.id}
            style={styles.itemCard}
            onPress={() => setSelectedItem(item)}
          >
            <View style={styles.itemHeader}>
              <Text style={styles.itemName}>{item.name}</Text>
              <Text style={styles.itemPrice}>{item.price} ብር</Text>
            </View>
            <Text style={styles.itemDescription}>{item.description}</Text>
            {item.preparationTime && (
              <Text style={styles.itemTime}>⏱️ {item.preparationTime} min</Text>
            )}
          </TouchableOpacity>
        ))}
        <View style={{ height: 20 }} />
      </ScrollView>

      {/* Item Detail Modal */}
      <Modal
        visible={!!selectedItem}
        transparent
        animationType="slide"
        onRequestClose={() => setSelectedItem(null)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <TouchableOpacity
              style={styles.modalClose}
              onPress={() => setSelectedItem(null)}
            >
              <Text style={styles.modalCloseText}>✕</Text>
            </TouchableOpacity>

            <Text style={styles.modalTitle}>{selectedItem?.name}</Text>
            <Text style={styles.modalDescription}>
              {selectedItem?.description}
            </Text>

            <View style={styles.modalPrice}>
              <Text style={styles.modalPriceLabel}>Price</Text>
              <Text style={styles.modalPriceValue}>
                {selectedItem?.price} ብር
              </Text>
            </View>

            <View style={styles.quantitySection}>
              <Text style={styles.quantityLabel}>Quantity</Text>
              <View style={styles.quantityControls}>
                <TouchableOpacity
                  style={styles.quantityButton}
                  onPress={() =>
                    setQuantity(Math.max(1, parseInt(quantity) - 1).toString())
                  }
                >
                  <Text style={styles.quantityButtonText}>−</Text>
                </TouchableOpacity>
                <TextInput
                  style={styles.quantityInput}
                  value={quantity}
                  onChangeText={setQuantity}
                  keyboardType="number-pad"
                />
                <TouchableOpacity
                  style={styles.quantityButton}
                  onPress={() =>
                    setQuantity((parseInt(quantity) + 1).toString())
                  }
                >
                  <Text style={styles.quantityButtonText}>+</Text>
                </TouchableOpacity>
              </View>
            </View>

            <TouchableOpacity
              style={styles.addButton}
              onPress={handleAddToCart}
            >
              <Text style={styles.addButtonText}>Add to Order</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f3f4f6',
  },
  header: {
    paddingHorizontal: 16,
    paddingVertical: 24,
    paddingTop: 40,
  },
  backButton: {
    marginBottom: 8,
  },
  backButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 13,
    color: '#e0e0e0',
  },
  content: {
    flex: 1,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  categoryCard: {
    marginBottom: 12,
    borderRadius: 12,
    overflow: 'hidden',
  },
  categoryGradient: {
    paddingVertical: 24,
    paddingHorizontal: 16,
    alignItems: 'flex-start',
  },
  categoryName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 4,
  },
  categoryItems: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.7)',
  },
  itemCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderLeftColor: '#3b82f6',
    borderLeftWidth: 4,
  },
  itemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  itemName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1f2937',
    flex: 1,
  },
  itemPrice: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#dc2626',
  },
  itemDescription: {
    fontSize: 13,
    color: '#6b7280',
    marginBottom: 8,
  },
  itemTime: {
    fontSize: 12,
    color: '#9ca3af',
  },
  modalContainer: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    maxHeight: '80%',
  },
  modalClose: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#f3f4f6',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalCloseText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#6b7280',
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1f2937',
    marginBottom: 8,
  },
  modalDescription: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 16,
  },
  modalPrice: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#e5e7eb',
    marginBottom: 16,
  },
  modalPriceLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#6b7280',
  },
  modalPriceValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#dc2626',
  },
  quantitySection: {
    marginBottom: 20,
  },
  quantityLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#1f2937',
    marginBottom: 8,
  },
  quantityControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  quantityButton: {
    width: 40,
    height: 40,
    borderRadius: 8,
    backgroundColor: '#f3f4f6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  quantityButtonText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#3b82f6',
  },
  quantityInput: {
    flex: 1,
    height: 40,
    borderWidth: 2,
    borderColor: '#e5e7eb',
    borderRadius: 8,
    paddingHorizontal: 12,
    fontSize: 14,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  addButton: {
    backgroundColor: '#3b82f6',
    borderRadius: 8,
    paddingVertical: 14,
    alignItems: 'center',
  },
  addButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: 'bold',
  },
});
