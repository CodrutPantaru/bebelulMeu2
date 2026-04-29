import 'dart:convert';

import 'package:bebelul_meu_mobile/features/resources/domain/models/article.dart';
import 'package:flutter/services.dart';

class ArticleRepository {
  ArticleRepository({AssetBundle? bundle}) : _bundle = bundle ?? rootBundle;

  final AssetBundle _bundle;

  Future<List<Article>> loadArticles() async {
    final manifestRaw =
        await _bundle.loadString('assets/articles_manifest.json');
    final paths = (jsonDecode(manifestRaw) as List<dynamic>)
        .map((item) => item.toString())
        .where((path) => path.startsWith('assets/articles/article-'))
        .where((path) => path.endsWith('.json'))
        .toList(growable: false);

    final articles = <Article>[];
    for (final path in paths) {
      final raw = await _bundle.loadString(path);
      final decoded = jsonDecode(raw) as Map<String, dynamic>;
      final article = Article.fromMap(decoded);
      if (article.slug.isNotEmpty && article.title.isNotEmpty) {
        articles.add(article);
      }
    }

    articles.sort((left, right) => right.id.compareTo(left.id));
    return articles;
  }
}

const resourceTopics = <ResourceTopic>[
  ResourceTopic(
    slug: 'respiratie-si-febra',
    title: 'Respiratie si febra',
    description: 'Semne de alarma, febra, tuse, wheezing si respiratie grea.',
    keywords: ['febra', 'respiratie', 'tuse', 'bronsiolita', 'wheezing'],
  ),
  ResourceTopic(
    slug: 'hranire-si-diversificare',
    title: 'Hranire si diversificare',
    description: 'Alaptare, formula, refuz alimentar si mese pe varste.',
    keywords: ['hranire', 'alaptare', 'formula', 'diversificare', 'lapte'],
  ),
  ResourceTopic(
    slug: 'somn-si-rutina',
    title: 'Somn si rutina',
    description: 'Rutine, treziri dese, somn de zi si somn in siguranta.',
    keywords: ['somn', 'rutina', 'treziri', 'patut'],
  ),
  ResourceTopic(
    slug: 'digestie-si-scaun',
    title: 'Digestie si scaun',
    description: 'Reflux, constipatie, diaree, scaune si varsaturi.',
    keywords: ['scaun', 'digestie', 'diaree', 'constipatie', 'reflux'],
  ),
  ResourceTopic(
    slug: 'piele-si-eruptii',
    title: 'Piele si eruptii',
    description: 'Iritatii, dermatita, urticarie si piele sensibila.',
    keywords: ['piele', 'eruptie', 'dermatita', 'urticarie', 'iritatie'],
  ),
  ResourceTopic(
    slug: 'nou-nascut',
    title: 'Nou-nascut',
    description: 'Primele saptamani, icter, cordon, fontanela si adaptare.',
    keywords: ['nou nascut', 'icter', 'cordon', 'fontanela'],
  ),
];
